import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongoose";
import Setting from "@/lib/models/Setting";

export async function GET() {
  try {
    await dbConnect();
    const feeSetting = await Setting.findOne({ key: "agentUpgradeFee" });
    const price = feeSetting && !isNaN(Number(feeSetting.value)) ? Number(feeSetting.value) : 30;

    return NextResponse.json({
      success: true,
      price,
      agentUpgradeFee: price,
    });
  } catch (err: any) {
    console.error("Fetch agent price error:", err);
    return NextResponse.json({ error: "Failed to fetch agent registration price" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized. Admin role required." }, { status: 401 });
    }

    const body = await req.json();
    const rawPrice = body.price !== undefined ? body.price : body.agentUpgradeFee;

    const numericPrice = Number(rawPrice);
    if (isNaN(numericPrice) || numericPrice < 0) {
      return NextResponse.json(
        { error: "Please provide a valid non-negative number for agent registration price." },
        { status: 400 }
      );
    }

    await dbConnect();
    const updated = await Setting.findOneAndUpdate(
      { key: "agentUpgradeFee" },
      { value: numericPrice },
      { upsert: true, returnDocument: "after" }
    );

    return NextResponse.json({
      success: true,
      message: "Agent registration price updated successfully.",
      price: Number(updated.value),
      agentUpgradeFee: Number(updated.value),
    });
  } catch (err: any) {
    console.error("Save agent price error:", err);
    return NextResponse.json({ error: "Failed to save agent registration price" }, { status: 500 });
  }
}

export const PATCH = POST;
export const PUT = POST;
