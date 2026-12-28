import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongoose";
import User from "@/lib/models/User";
import Order from "@/lib/models/Order";
import AfaOrder from "@/lib/models/AfaOrder";
import Transaction from "@/lib/models/Transaction";
import Setting from "@/lib/models/Setting";


export const dynamic = "force-dynamic";

// GET /api/afa - Fetch the current AFA registration price and current user's AFA orders
export async function GET() {
  try {
    await dbConnect();
    const afaPriceDoc = await Setting.findOne({ key: "afaRegistrationPrice" });
    const price = afaPriceDoc && afaPriceDoc.value !== undefined ? Number(afaPriceDoc.value) : 5.0;

    const session = await getServerSession(authOptions);
    let orders: any[] = [];

    if (session?.user) {
      const userId = (session.user as any).id;
      if (userId) {
        // Query primary AfaOrder collection
        const afaOrders = await AfaOrder.find({ user: userId })
          .sort({ createdAt: -1 })
          .lean();

        const afaTxIds = new Set(afaOrders.map((o) => o.transaction_id));

        // Query legacy Order collection
        const legacyOrders = await Order.find({
          user: userId,
          $or: [
            { bundleName: { $regex: /AFA/i } },
            { transaction_id: { $regex: /AFA/i } },
            { fullName: { $exists: true, $ne: "" } },
          ],
        })
          .sort({ createdAt: -1 })
          .lean();

        orders = [
          ...afaOrders,
          ...legacyOrders.filter((o) => !afaTxIds.has(o.transaction_id)),
        ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
    }

    return NextResponse.json({ price, orders });
  } catch (error: any) {
    console.error("Error fetching AFA registration data:", error);
    return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const identifier = (session.user as any).id || request.headers.get("x-forwarded-for") || "anonymous";
  

    const { fullName, phoneNumber, ghanaCard, location } = await request.json();

    // Validations
    if (!fullName || fullName.trim().length < 3) {
      return NextResponse.json({ error: "Full Name (min 3 characters) is required" }, { status: 400 });
    }
    if (!phoneNumber || !/^0\d{9}$/.test(phoneNumber)) {
      return NextResponse.json({ error: "A valid 10-digit phone number starting with 0 is required" }, { status: 400 });
    }
    if (!ghanaCard || !/^GHA-\d{9}-\d$/i.test(ghanaCard)) {
      return NextResponse.json({ error: "A valid Ghana Card number in the format GHA-XXXXXXXXX-X is required" }, { status: 400 });
    }
    if (!location || location.trim().length < 3) {
      return NextResponse.json({ error: "A detailed location/address (min 3 chars) is required" }, { status: 400 });
    }

    await dbConnect();

    // Fetch the dynamic price from settings
    const afaPriceDoc = await Setting.findOne({ key: "afaRegistrationPrice" });
    const AFA_REGISTRATION_PRICE = afaPriceDoc && afaPriceDoc.value !== undefined ? Number(afaPriceDoc.value) : 5.0;

    // Atomically check and deduct wallet balance
    const user = await User.findOneAndUpdate(
      { _id: (session.user as any).id, walletBalance: { $gte: AFA_REGISTRATION_PRICE } },
      { $inc: { walletBalance: -AFA_REGISTRATION_PRICE } },
      { new: true }
    );

    if (!user) {
      return NextResponse.json(
        { error: `Insufficient wallet balance. Price is GH₵${AFA_REGISTRATION_PRICE.toFixed(2)}.` },
        { status: 400 }
      );
    }

    const newTxId = `AFA-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Create primary AfaOrder
    const afaOrder = await AfaOrder.create({
      user: user._id,
      transaction_id: newTxId,
      fullName: fullName.trim(),
      phoneNumber: phoneNumber.trim(),
      ghanaCard: ghanaCard.trim().toUpperCase(),
      location: location.trim(),
      network: "MTN",
      bundleName: "AFA Registration Package",
      price: AFA_REGISTRATION_PRICE,
      status: "pending",
    });

    // Also mirror to generic Order collection
    await Order.create({
      user: user._id,
      transaction_id: newTxId,
      bundleName: "AFA Registration Package",
      network: "MTN",
      price: AFA_REGISTRATION_PRICE, 
      phoneNumber: phoneNumber.trim(),
      status: "pending",
      fullName: fullName.trim(),  
      ghanaCard: ghanaCard.trim().toUpperCase(),
      location: location.trim(),
    }).catch((err) => console.error("Mirror to Order failed:", err));

    // Submit the registration to the Datarjust AFA API for fulfillment
    try {
      const apiKey = process.env.DATARJUST_API_KEY;
      if (!apiKey) throw new Error("DATARJUST_API_KEY is not configured");

      const response = await fetch("https://datarjust.com/api/afa", {
        method: "POST",
        headers: {
          "X-API-Key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: afaOrder.fullName,
          phone: afaOrder.phoneNumber,
          ghana_card: afaOrder.ghanaCard,
          location: afaOrder.location,
        }),
      });

      const data = await response.json().catch(() => null);
      console.log("Datarjust AFA response:", response.status, data);

      const accepted =
        response.ok &&
        data !== null &&
        !data.error &&
        data.success !== false &&
        !["error", "failed"].includes(String(data.status).toLowerCase());

      // If it goes through, change the status to processing
      if (accepted) {
        afaOrder.status = "processing";
        afaOrder.providerResponse = data;
        await afaOrder.save();

        await Order.findOneAndUpdate(
          { transaction_id: newTxId },
          { status: "processing" }
        ).catch(() => {});
      } else {
        // Left as "pending" so an admin can follow up
        afaOrder.providerResponse = data ?? { httpStatus: response.status };
        await afaOrder.save();
      }
    } catch (providerError: any) {
      console.error("Datarjust AFA API error:", providerError);
    }

    // Create Transaction Log
    await Transaction.create({
      user: user._id,
      type: "purchase",
      amount: AFA_REGISTRATION_PRICE,
      paymentMethod: "wallet",
      reference: newTxId,
      description: `AFA registration for ${fullName.trim()} (${phoneNumber})`,
      status: "success",
    });

    return NextResponse.json({
      success: true,
      message: "AFA Registration successful",
      walletBalance: user.walletBalance,
      order: afaOrder,
    });
  } catch (error: any) {
    console.error("AFA registration error:", error);
    return NextResponse.json(
      { error: "Server error. Please try again." },
      { status: 500 }
    );
  }
}
