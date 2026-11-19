import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongoose";
import User from "@/lib/models/User";
import AgentStore from "@/lib/models/AgentStore";
import Transaction from "@/lib/models/Transaction";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const userId = (session.user as any).id;
    const user = await User.findById(userId);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    let agentStore = null;

    if (user.role === "agent" || user.role === "admin") {
      agentStore = await AgentStore.findOne({ user: user._id });

      // If user is an agent but hasn't had a store created yet, auto-provision one
      if (!agentStore) {
        const rawSlug = (user.name || "agent")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "") || "mystore";

        // Check if slug is taken
        const existingWithSlug = await AgentStore.findOne({ slug: rawSlug });
        const finalSlug = existingWithSlug
          ? `${rawSlug}-${user._id.toString().slice(-4)}`
          : rawSlug;

        agentStore = await AgentStore.create({
          user: user._id,
          storeName: user.name ? `${user.name}'s Store` : "My Reseller Store",
          slug: finalSlug,
          description: "Welcome to my data store! Cheap, fast and reliable bundles.",
          whatsappSupport: user.phone || "",
          isActive: true,
          totalSalesCount: 0,
          totalProfit: 0,
        });
      }
    }

    const transactions = await Transaction.find({ user: user._id })
      .sort({ createdAt: -1 })
      .limit(15);

    return NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        walletBalance: user.walletBalance || 0,
      },
      agentStore,
      transactions,
    });
  } catch (error: any) {
    console.error("Dashboard API GET error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const userId = (session.user as any).id;
    const user = await User.findById(userId);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.role !== "agent" && user.role !== "admin") {
      return NextResponse.json(
        { error: "Access denied. Agent role required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { storeName, description, whatsappSupport } = body;

    const rawSlug = (user.name || "agent")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "mystore";

    const agentStore = await AgentStore.findOneAndUpdate(
      { user: user._id },
      {
        $set: {
          storeName: storeName || (user.name ? `${user.name}'s Store` : "My Reseller Store"),
          description: description || "",
          whatsappSupport: whatsappSupport || "",
        },
        $setOnInsert: {
          slug: `${rawSlug}-${user._id.toString().slice(-4)}`,
          isActive: true,
          totalSalesCount: 0,
          totalProfit: 0,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    return NextResponse.json({ success: true, agentStore });
  } catch (error: any) {
    console.error("Dashboard API POST error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

