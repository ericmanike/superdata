import dbConnect from "@/lib/mongoose";
import Order from "@/lib/models/Order";
import { NextResponse } from "next/server";


export async function POST(request: Request) {
  try {
    await dbConnect();

    const data = await request.json().catch(() => ({}));
    console.log("Received webhook data:", data);

    const event = data.event || request.headers.get("x-webhook-event");

    if (event === "webhook.test") {
      return NextResponse.json({ success: true, message: "Webhook test received" });
    }

    if (event === "balance.low") {
      return NextResponse.json({ success: true, message: "Low balance notification received" });
    }

    // Process single or legacy format
    const reference = data.reference || data.orderId || data.order_code;
    const status = data.status;

    if (reference && status) {
      const incomingStatus = String(status).toLowerCase();
      let normalizedStatus: "pending" | "delivered" | "failed" | "reversed" = "pending";

      if (["processed", "delivered", "completed", "success", "successful"].includes(incomingStatus)) {
        normalizedStatus = "delivered";
      } else if (["failed", "canceled", "cancelled", "rejected", "unsuccessful"].includes(incomingStatus)) {
        normalizedStatus = "failed";
      } else if (["reversed", "refunded"].includes(incomingStatus)) {
        normalizedStatus = "reversed";
      }

      const order = await Order.findOne({
        $or: [
          { transaction_id: reference },
          { transaction_id: `Paid_${reference}` },
          { transactionId: reference },
        ],
      });

      if (order) {
        const previousStatus = order.status;
        order.status = normalizedStatus;
        await order.save();
        console.log(`Order [${order._id}] status updated to [${normalizedStatus}] via webhook`);
      }
    }

    // Process bulk items if present
    if (data.type === "bulk" && Array.isArray(data.items)) {
      for (const item of data.items) {
        const itemRef = item.orderId || item.reference || item.order_code;
        if (!itemRef || !item.status) continue;

        const incomingStatus = String(item.status).toLowerCase();
        let normalizedStatus: "pending" | "delivered" | "failed" | "reversed" = "pending";

        if (["processed", "delivered", "completed", "success", "successful"].includes(incomingStatus)) {
          normalizedStatus = "delivered";
        } else if (["failed", "canceled", "cancelled", "rejected", "unsuccessful"].includes(incomingStatus)) {
          normalizedStatus = "failed";
        } else if (["reversed", "refunded"].includes(incomingStatus)) {
          normalizedStatus = "reversed";
        }

        const order = await Order.findOne({
          $or: [
            { transaction_id: itemRef },
            { transaction_id: `Paid_${itemRef}` },
            { transactionId: itemRef },
          ],
        });

        if (order) {
          order.status = normalizedStatus;
          await order.save();
        }
      }
    }

    return NextResponse.json({ received: true, success: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}


/*
Received webhook data: {
  type: 'order_item',
  status: 'PROCESSING',
  previous_status: 'PLACED',
  user_id: 442,
  occurred_at: '2026-03-11T14:01:30+00:00',
  id: 408715,
  order_code: 'ORDER-209081',
  reference: '44217732375380990543442518',
  amount: 4,
  metadata: {
    package_id: 1,
    beneficiary_number: '0543442518',
    api_status: null,
    payment_status: 'success'
  }
}















*/