import { emailSignUp } from "@/services/authService";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

// Mobile-friendly signup endpoint.
//
// - Validates email/password/fullName/role
// - Creates user in database with hashed password
// - Creates the normal cookie session
// - ALSO returns the same session value as a Bearer token
//
// React Native can store the returned token and send it via:
//   Authorization: Bearer <token>

export async function POST(request: NextRequest) {
  try {
    const {
      email,
      password,
      fullName,
      role = "student",
    } = await request.json();

    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: "email, password, and fullName are required" },
        { status: 400 }
      );
    }

    // logical change: sign up only for students [Post MVP refactors]
    if (role !== "student") {
      return NextResponse.json(
        { error: "Only student registration is allowed" },
        { status: 400 }
      );
    }

    await emailSignUp(email, password, fullName, role);

    // emailSignUp() creates the cookie session. We reuse the same encrypted session cookie value as a token.
    const sessionToken = (await cookies()).get("session")?.value;

    if (!sessionToken) {
      return NextResponse.json(
        { error: "Failed to create session" },
        { status: 500 }
      );
    }

    return NextResponse.json({ token: sessionToken }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    // Match common auth failures as 400
    if (
      message.toLowerCase().includes("duplicate") ||
      message.toLowerCase().includes("already exists") ||
      message.toLowerCase().includes("unique")
    ) {
      return NextResponse.json({ error: message }, { status: 400 });
    }

    return NextResponse.json(
      {
        error: "Failed to signup",
        message,
      },
      { status: 500 }
    );
  }
}
