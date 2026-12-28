import { NextResponse } from "next/server";

export interface WithdrawPayload {
  amount: number;
  phoneNumber: string;
  momoName: string;
}

export const withdrawSchema = {
  validate(data: any): { isValid: boolean; error?: string; data?: WithdrawPayload } {
    if (!data || typeof data !== "object") {
      return { isValid: false, error: "Invalid request payload." };
    }


    
    const amount = Number(data.amount);
    if (isNaN(amount) || amount < 10) {
      return { isValid: false, error: "Withdrawal amount must be at least GH₵ 10.00" };
    }

    const phoneNumber = typeof data.phoneNumber === "string" ? data.phoneNumber.trim() : "";
    if (!/^\d{10}$/.test(phoneNumber)) {
      return { isValid: false, error: "Please enter a valid 10-digit mobile money phone number." };
    }

    const momoName = typeof data.momoName === "string" ? data.momoName.trim() : "";
    if (!momoName) {
      return { isValid: false, error: "Mobile money account name is required." };
    }

    return {
      isValid: true,
      data: {
        amount,
        phoneNumber,
        momoName,
      },
    };
  },
};

export async function validateBody<T>(
  req: Request,
  schema: { validate: (body: any) => { isValid: boolean; error?: string; data?: T } }
): Promise<
  | { success: true; data: T }
  | { success: false; response: NextResponse }
> {
  try {
    const body = await req.json();
    const result = schema.validate(body);
    if (!result.isValid || !result.data) {
      return {
        success: false,
        response: NextResponse.json(
          { error: result.error || "Validation failed" },
          { status: 400 }
        ),
      };
    }
    return {
      success: true,
      data: result.data,
    };
  } catch (err) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Invalid JSON in request body." },
        { status: 400 }
      ),
    };
  }
}

