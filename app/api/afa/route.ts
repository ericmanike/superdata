import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongoose";
import User from "@/lib/models/User";
import Order from "@/lib/models/Order";
import Transaction from "@/lib/models/Transaction";
import Setting from "@/lib/models/Setting";


export const dynamic = "force-dynamic";

// GET /api/afa - Fetch the current AFA registration price
export async function GET() {
  try {
    await dbConnect();
    const afaPriceDoc = await Setting.findOne({ key: "afaRegistrationPrice" });
    const price = afaPriceDoc && afaPriceDoc.value !== undefined ? Number(afaPriceDoc.value) : 5.0;
    return NextResponse.json({ price });
  } catch (error: any) {
    console.error("Error fetching AFA registration price:", error);
    return NextResponse.json({ error: "Failed to fetch price" }, { status: 500 });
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
    if (!fullName || !fullName.trim()) {
      return NextResponse.json({ error: "Full Name is required" }, { status: 400 });
    }
    if (!phoneNumber || !/^\d{10}$/.test(phoneNumber)) {
      return NextResponse.json({ error: "A valid 10-digit phone number is required" }, { status: 400 });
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

    // Create Order
    const order = await Order.create({
      user: user._id,
      transaction_id: newTxId,
      bundleName: "AFA Registration Package",
      network: "MTN",
      price: AFA_REGISTRATION_PRICE, 
      phoneNumber,
      status: "pending",
      fullName: fullName.trim(),  
      ghanaCard: ghanaCard.trim().toUpperCase(),
      location: location.trim(),
    });

    // Call Datarjust Bulk Purchase API for fulfillment
    const apiKey = process.env.DATARJUST_API_KEY || "YOUR_API_KEY";
    const bundleId = Number(process.env.DATARJUST_AFA_BUNDLE_ID || 1);

    try {
      const response = await fetch("https://datarjust.com/api/bulk-purchase", {
        method: "POST",
        headers: {
          "X-API-Key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orders: [
            { bundle_id: bundleId, recipient: phoneNumber.trim() },
          ],
        }),
      });

      const data = await response.json().catch(() => ({}));
      console.log("Datarjust AFA purchase response:", data);

      // If it goes through, change the status to processing
      if (response.ok && (data.status === "success" || data.success || !data.error)) {
        order.status = "processing";
        await order.save();
      }
    } catch (providerError: any) {
      console.error("Datarjust bulk-purchase API error:", providerError);
    }    // Create Transaction Log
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
      order,
    });
  } catch (error: any) {
    console.error("AFA registration error:", error);
    return NextResponse.json(
      { error: "Server error. Please try again." },
      { status: 500 }
    );
  }
}
