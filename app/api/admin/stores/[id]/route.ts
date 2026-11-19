import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongoose";
import AgentStore from "@/lib/models/AgentStore";
import StoreBundle from "@/lib/models/StoreBundle";
import Bundle from "@/lib/models/Bundle";
import User from "@/lib/models/User";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    await dbConnect();
    const _u = User;
    const _b = Bundle;

    const store = await AgentStore.findById(id).populate(
      "user",
      "name email phone role walletBalance"
    );

    if (!store) {
      return NextResponse.json({ error: "Store not found" }, { status: 404 });
    }

    const storeBundles = await StoreBundle.find({ agent: store.user?._id || store.user }).populate(
      "bundle",
      "name network price"
    );

    return NextResponse.json({ store, storeBundles });
  } catch (err: any) {
    console.error("Admin store detail error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    await dbConnect();

    // Check if slug is being updated and if it is unique
    if (body.slug) {
      const existing = await AgentStore.findOne({
        slug: body.slug.trim(),
        _id: { $ne: id },
      });
      if (existing) {
        return NextResponse.json(
          { error: "This store URL slug is already taken by another store." },
          { status: 400 }
        );
      }
    }

    const updated = await AgentStore.findByIdAndUpdate(
      id,
      { $set: body },
      { returnDocument: "after" }
    ).populate("user", "name email phone role walletBalance");

    if (!updated) {
      return NextResponse.json({ error: "Store not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, store: updated });
  } catch (err: any) {
    console.error("Admin store update error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    await dbConnect();

    const deleted = await AgentStore.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Store not found" }, { status: 404 });
    }

    // Also delete any custom store bundles configured by this agent
    await StoreBundle.deleteMany({ agent: deleted.user });

    return NextResponse.json({ success: true, message: "Store deleted successfully" });
  } catch (err: any) {
    console.error("Admin store delete error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
