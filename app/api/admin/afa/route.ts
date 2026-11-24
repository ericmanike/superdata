import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongoose";
import Order from "@/lib/models/Order";
import AfaOrder from "@/lib/models/AfaOrder";
import Setting from "@/lib/models/Setting";
import User from "@/lib/models/User";

export const dynamic = "force-dynamic";

// GET /api/admin/afa - Fetch all AFA registration orders
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const _u = User; // register model for population

    // Fetch primary AfaOrder records
    const afaOrders = await AfaOrder.find()
      .populate("user", "name email phone role")
      .sort({ createdAt: -1 })
      .lean();

    // Fetch any legacy AFA orders from Order collection
    const afaTxIds = new Set(afaOrders.map((o) => o.transaction_id));
    const legacyOrders = await Order.find({
      $or: [
        { bundleName: { $regex: /AFA/i } },
        { transaction_id: { $regex: /AFA/i } },
        { fullName: { $exists: true, $ne: "" } },
      ],
    })
      .populate("user", "name email phone role")
      .sort({ createdAt: -1 })
      .lean();

    const combinedOrders = [
      ...afaOrders,
      ...legacyOrders.filter((o) => !afaTxIds.has(o.transaction_id)),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json(combinedOrders);
  } catch (error: any) {
    console.error("Error fetching AFA orders:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT /api/admin/afa - Update dynamic AFA registration price
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { price } = await request.json();
    const numericPrice = parseFloat(price);

    if (isNaN(numericPrice) || numericPrice < 0) {
      return NextResponse.json({ error: "Invalid price value" }, { status: 400 });
    }

    await dbConnect();

    await Setting.findOneAndUpdate(
      { key: "afaRegistrationPrice" },
      { value: numericPrice.toString() },
      { upsert: true, new: true }
    );

    return NextResponse.json({ success: true, price: numericPrice });
  } catch (error: any) {
    console.error("Error updating AFA price:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH /api/admin/afa - Update AFA order status
export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, status } = await request.json();

    if (!id || !status) {
      return NextResponse.json({ error: "Missing order id or status" }, { status: 400 });
    }

    await dbConnect();
    const _u = User;

    let updatedOrder: any = await AfaOrder.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).populate("user", "name email phone role");

    if (updatedOrder?.transaction_id) {
      await Order.findOneAndUpdate(
        { transaction_id: updatedOrder.transaction_id },
        { status }
      ).catch(() => {});
    }

    if (!updatedOrder) {
      // Fallback to legacy Order
      updatedOrder = await Order.findByIdAndUpdate(
        id,
        { status },
        { new: true }
      ).populate("user", "name email phone role");
    }

    if (!updatedOrder) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(updatedOrder);
  } catch (error: any) {
    console.error("Error updating AFA order status:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/admin/afa - Delete an AFA order
export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing order id" }, { status: 400 });
    }

    await dbConnect();

    const deletedAfa = await AfaOrder.findByIdAndDelete(id);
    if (deletedAfa?.transaction_id) {
      await Order.findOneAndDelete({ transaction_id: deletedAfa.transaction_id }).catch(() => {});
    }
    const deletedOrder = await Order.findByIdAndDelete(id).catch(() => null);

    if (!deletedAfa && !deletedOrder) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "AFA order deleted" });
  } catch (error: any) {
    console.error("Error deleting AFA order:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
