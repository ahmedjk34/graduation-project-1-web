import { verifyResetPasswordToken } from "@/lib/session";
import { sendResetPasswordEmail } from "@/services/emailService";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    await sendResetPasswordEmail(email);
    return NextResponse.json({ message: "Reset password email sent" });
  } catch (error) {
    console.error("Failed to reset password:", error);
    return NextResponse.json(
      { error: "Failed to reset password" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token") as string;
    if (!token) {
      return NextResponse.json({ error: "Token is required" }, { status: 400 });
    }
    const payload = await verifyResetPasswordToken(token);
    return NextResponse.json({ payload });
  } catch (error) {
    console.error("Failed to verify reset password token:", error);
    return NextResponse.json(
      { error: "Failed to verify reset password token" },
      { status: 500 }
    );
  }
}
