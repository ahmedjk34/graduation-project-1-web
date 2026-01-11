import { verifyResetPasswordToken } from "@/lib/session";
import { sendResetPasswordEmail } from "@/services/emailService";
import { NextRequest, NextResponse } from "next/server";
import { isEmailTiedToAccount, resetPassword } from "@/services/authService";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const isTiedToAccount = await isEmailTiedToAccount(email);
    if (!isTiedToAccount) {
      return NextResponse.json(
        { error: "Email is not tied to an account" },
        { status: 400 }
      );
    }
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
    if (!payload) {
      return NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 400 }
      );
    }
    return NextResponse.json({ payload });
  } catch (error) {
    console.error("Failed to verify reset password token:", error);
    return NextResponse.json(
      { error: "Failed to verify reset password token" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    await resetPassword(email, password);
    return NextResponse.json({ message: "Password reset successfully" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Failed to reset password:", error);
    return NextResponse.json(
      { error: "Failed to reset password", message },
      { status: 500 }
    );
  }
}
