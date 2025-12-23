import { emailSignIn } from "@/services/authService";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

/**
 * Mobile-friendly login endpoint.
 *
 * - Validates email/password (same logic as web login)
 * - Creates the normal cookie session
 * - ALSO returns the same session value as a Bearer token
 *
 * React Native can store the returned token and send it via:
 *   Authorization: Bearer <token>
 */
export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "email and password are required" },
        { status: 400 }
      );
    }

    await emailSignIn(email, password);

    // emailSignIn() creates the cookie session. We reuse the same encrypted session cookie value as a token.
    const sessionToken = (await cookies()).get("session")?.value;

    if (!sessionToken) {
      return NextResponse.json(
        { error: "Failed to create session" },
        { status: 500 }
      );
    }

    return NextResponse.json({ token: sessionToken }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    // Match common auth failures as 401
    if (
      message.toLowerCase().includes("invalid") ||
      message.toLowerCase().includes("not found")
    ) {
      return NextResponse.json({ error: message }, { status: 401 });
    }

    return NextResponse.json(
      {
        error: "Failed to login",
        message,
      },
      { status: 500 }
    );
  }
}
