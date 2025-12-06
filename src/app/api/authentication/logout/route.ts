import { NextResponse } from "next/server";

import { logout } from "@/services/authService";

export async function POST() {
  try {
    await logout();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Logout error:", error);
    return NextResponse.json({ error: "Failed to log out." }, { status: 500 });
  }
}
