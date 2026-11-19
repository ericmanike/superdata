import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongoose";
import Setting from "@/lib/models/Setting";

export async function GET() {
  try {
    await dbConnect();
    const setting = await Setting.findOne({ key: "ordersClosed" });
    return NextResponse.json({
      ordersClosed: setting ? Boolean(setting.value) : false,
    });
  } catch (err: any) {
    console.error("Fetch orders status error:", err);
    return NextResponse.json({ ordersClosed: false });
  }
}
