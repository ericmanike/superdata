import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongoose";
import User from "@/lib/models/User";
import Withdrawal from "@/lib/models/Withdrawal";
import AgentStore from "@/lib/models/AgentStore";
import Transaction from "@/lib/models/Transaction";
import { validateBody, withdrawSchema } from "@/lib/schemas";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const validation = await validateBody(req, withdrawSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { amount: valAmount, phoneNumber, momoName } = validation.data;

    await dbConnect();

    if (valAmount < 10) { 
      return NextResponse.json(
        { error: "Withdrawal amount must be at least GH₵ 10.00" },
        { status: 400 }
      );
    }

    // Retrieve agent profile
    const user = await User.findById((session.user as any).id);
    if (!user) {
      return NextResponse.json({ error: "Agent account not found" }, { status: 404 });
    }

    if (user.role !== "agent" && user.role !== "admin") {
      return NextResponse.json({ error: "Access denied. Agent role required." }, { status: 403 });
    }

    // Atomically check and deduct amount from agent store total profit
    const updatedStore = await AgentStore.findOneAndUpdate(
      { user: user._id, totalProfit: { $gte: valAmount } },
      { $inc: { totalProfit: -valAmount } },
      { returnDocument: "after" }
    );

    if (!updatedStore) {
      const existingStore = await AgentStore.findOne({ user: user._id });
      if (!existingStore) {
        return NextResponse.json({ error: "Agent store not found" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Insufficient store profit balance for this withdrawal" },
        { status: 400 }
      );
    }

    // Create a new pending withdrawal log
    const withdrawal = await Withdrawal.create({
      agent: user._id,
      amount: valAmount,
      phoneNumber,
      momoName,
      status: "pending",
    });

    // Create a corresponding debit transaction
    await Transaction.create({
      user: user._id,
      type: "purchase", // matches enum constraint
      paymentMethod: "momo",
      amount: valAmount,
      reference: `WDR-${withdrawal._id.toString().substring(0, 8).toUpperCase()}-${Date.now().toString().slice(-4)}`,
      description: `Withdrawal request of GH₵ ${valAmount.toFixed(2)} to ${momoName} (${phoneNumber})`,
      status: "pending",
    });

    return NextResponse.json({
      message: "Withdrawal request submitted successfully.",
      withdrawal,
      newTotalProfit: updatedStore.totalProfit,
    });
  } catch (error: any) {
    console.error("Error processing agent withdrawal:", error);
    return NextResponse.json(
      { error: "Internal server error. Please try again." },
      { status: 500 }
    );
  }
}
