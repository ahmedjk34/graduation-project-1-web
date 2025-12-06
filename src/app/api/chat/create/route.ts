import { NextRequest, NextResponse } from "next/server";
// OLD SUPABASE AUTH - COMMENTED OUT
// import { createAnonClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/session";
import { createChat } from "@/services/chatService";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: "Chat name is required" },
        { status: 400 }
      );
    }

    // OLD SUPABASE AUTH - COMMENTED OUT
    // const supabase = await createAnonClient();
    // const {
    //   data: { user },
    // } = await supabase.auth.getUser();

    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const chat = await createChat(user.id, name.trim());
    return NextResponse.json({ chat });
  } catch (error) {
    console.error("Create chat API error:", error);
    return NextResponse.json(
      {
        error: "Failed to create chat",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
