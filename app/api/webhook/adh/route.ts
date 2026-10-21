import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongoose";
import Order from "@/lib/models/Order";
import User from "@/lib/models/User";
import crypto from "crypto";

/**
 * ADH Group Webhook Handler
 * Endpoint: POST /api/webhook/adh
 * Docs: https://www.adhgroupgh.com/docs/v1#webhooks
 */
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const eventHeader = req.headers.get("x-webhook-event") || req.headers.get("x-event-type");
    const signatureHeader = req.headers.get("x-webhook-signature") || req.headers.get("x-adh-signature");

    console.log(`🔔 Received ADH Webhook [Event: ${eventHeader || "N/A"}]:`, rawBody);

    // Verify HMAC SHA256 Signature if secret is configured
    const webhookSecret = process.env.ADH_WEBHOOK_SECRET;
    if (webhookSecret && signatureHeader) {
      const expectedDigest = crypto
        .createHmac("sha256", webhookSecret)
        .update(rawBody)
        .digest("hex");

      const providedDigest = signatureHeader.replace(/^sha256=/i, "").trim();

      if (expectedDigest !== providedDigest) {
        console.warn("⚠️ Invalid ADH Webhook signature digest");
        return NextResponse.json(
          { success: false, message: "Invalid webhook signature" },
          { status: 401 }
        );
      }
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON payload" },
        { status: 400 }
      );
    }

    const event = payload.event || eventHeader;

    // 1. Handle Test Webhook
    if (event === "webhook.test") {
      console.log("✅ ADH Webhook test ping received.");
      return NextResponse.json({
        success: true,
        message: "Webhook test received successfully",
      });
    }

    // 2. Handle Low Balance Notification
    if (event === "balance.low") {
      console.warn("⚠️ ADH Group Low Balance Alert Received:", payload);
      return NextResponse.json({
        success: true,
        message: "Low balance notification received",
      });
    }

    // 3. Handle Order Status Updates
    await dbConnect();

    // Helper function to update status for a single order
    const processOrderUpdate = async (item: {
      orderId?: string;
      reference?: string;
      order_code?: string;
      status?: string;
      recipient?: string;
      msisdn?: string;
    }) => {
      const targetRef = item.orderId || item.reference || item.order_code;
      if (!targetRef || !item.status) return null;

      const incomingStatus = item.status.toLowerCase();
      let normalizedStatus: "pending" | "delivered" | "failed" | "reversed" = "pending";

      if (["processed", "delivered", "completed", "success", "successful"].includes(incomingStatus)) {
        normalizedStatus = "delivered";
      } else if (["failed", "canceled", "cancelled", "rejected", "unsuccessful"].includes(incomingStatus)) {
        normalizedStatus = "failed";
      } else if (["reversed", "refunded"].includes(incomingStatus)) {
        normalizedStatus = "reversed";
      } else if (["pending", "processing"].includes(incomingStatus)) {
        normalizedStatus = "pending";
      }

      // Find matching order in DB
      const order = await Order.findOne({
        $or: [
          { transaction_id: targetRef },
          { transaction_id: `Paid_${targetRef}` },
          { transactionId: targetRef },
        ],
      });

      if (!order) {
        console.warn(`⚠️ ADH Webhook: No order found matching reference [${targetRef}]`);
        return null;
      }

      const previousStatus = order.status;
      order.status = normalizedStatus;
      await order.save();

      console.log(`📦 ADH Webhook: Order [${order._id}] (${targetRef}) status updated: ${previousStatus} ➡️ ${normalizedStatus}`);

      // Auto-refund user wallet if order fails/reverses and wasn't already failed/reversed
      if (
        (normalizedStatus === "failed" || normalizedStatus === "reversed") &&
        previousStatus !== "failed" &&
        previousStatus !== "reversed" &&
        order.user &&
        order.price > 0
      ) {
        const updatedUser = await User.findByIdAndUpdate(
          order.user,
          { $inc: { walletBalance: order.price } },
          { returnDocument: "after" }
        );
        if (updatedUser) {
          console.log(`💰 ADH Webhook: Automatically refunded ₵${order.price} to user [${order.user}] for failed order [${order._id}]`);
        }
      }

      return order;
    };

    // Single order update payload
    if (payload.type === "single" || payload.orderId || payload.reference) {
      await processOrderUpdate(payload);
    }

    // Bulk order update payload
    if (payload.type === "bulk" && Array.isArray(payload.items)) {
      for (const item of payload.items) {
        await processOrderUpdate(item);
      }
    }

    return NextResponse.json({
      success: true,
      message: "ADH Webhook processed successfully",
    });
  } catch (error: any) {
    console.error("❌ Error processing ADH Webhook:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
