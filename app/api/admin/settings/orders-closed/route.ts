import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongoose";
import Setting from "@/lib/models/Setting";

export async function GET() {
  try {
    await dbConnect();
    const feeSetting = await Setting.findOne({ key: "agentUpgradeFee" });
    const ordersClosedSetting = await Setting.findOne({ key: "ordersClosed" });

    return NextResponse.json({
      agentUpgradeFee: feeSetting ? Number(feeSetting.value) : 30,
      ordersClosed: ordersClosedSetting ? Boolean(ordersClosedSetting.value) : false,
    });
  } catch (err: any) {
    console.error("Admin settings fetch error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    await dbConnect();

    if (body.agentUpgradeFee !== undefined) {
      const numFee = Number(body.agentUpgradeFee);
      if (!isNaN(numFee) && numFee >= 0) {
        await Setting.findOneAndUpdate(
          { key: "agentUpgradeFee" },
          { value: numFee },
          { upsert: true, returnDocument: "after" }
        );
      }
    }

    if (body.ordersClosed !== undefined) {
      await Setting.findOneAndUpdate(
        { key: "ordersClosed" },
        { value: Boolean(body.ordersClosed) },
        { upsert: true, returnDocument: "after" }
      );
    }

    const feeSetting = await Setting.findOne({ key: "agentUpgradeFee" });
    const ordersClosedSetting = await Setting.findOne({ key: "ordersClosed" });

    return NextResponse.json({
      success: true,
      agentUpgradeFee: feeSetting ? Number(feeSetting.value) : 30,
      ordersClosed: ordersClosedSetting ? Boolean(ordersClosedSetting.value) : false,
    });
  } catch (err: any) {
    console.error("Admin settings update error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const PATCH = POST;
