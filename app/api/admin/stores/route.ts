import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongoose";
import AgentStore from "@/lib/models/AgentStore";
import User from "@/lib/models/User";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    // Ensure User model is registered
    const _ = User;

    const stores = await AgentStore.find()
      .populate("user", "name email phone role walletBalance")
      .sort({ createdAt: -1 });

    return NextResponse.json(stores);
  } catch (err: any) {
    console.error("Admin stores fetch error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
