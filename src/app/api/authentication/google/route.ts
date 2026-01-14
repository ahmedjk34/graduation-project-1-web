import { googleSignIn } from "@/services/authService";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

// Mobile-friendly Google authentication endpoint.
//
// - Validates Google ID token
// - Verifies Najah domain
// - Creates or links Google account to profile
// - Creates the normal cookie session
// - ALSO returns the same session value as a Bearer token
//
// React Native can store the returned token and send it via:
//   Authorization: Bearer <token>

export async function POST(request: NextRequest) {
  try {
    const { idToken } = await request.json();

    if (!idToken) {
      return NextResponse.json(
        { error: "idToken is required" },
        { status: 400 }
      );
    }

    await googleSignIn(idToken);

    // googleSignIn() creates the cookie session. We reuse the same encrypted session cookie value as a token.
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
    // I assume this is for domain/verification failures as 403
    if (
      message.toLowerCase().includes("domain") ||
      message.toLowerCase().includes("invalid")
    ) {
      return NextResponse.json({ error: message }, { status: 403 });
    }

    return NextResponse.json(
      {
        error: "Failed to authenticate with Google",
        message,
      },
      { status: 500 }
    );
  }
}
