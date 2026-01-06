import { NextRequest, NextResponse } from "next/server";
// OLD SUPABASE AUTH - COMMENTED OUT
// import { createAnonClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/session";
import { callDecksChat, callRAGChat } from "@/services/aiService";
import {
  createChat,
  getUserChats,
  getChatMessages,
  saveMessage,
  updateChatName,
  deleteChat,
} from "@/services/chatService";
import { Message } from "@/types";
import { truncateText } from "@/utils/generalUtils";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      chatId,
      message,
      conversationHistory: passedHistory,
      useDecksChat,
      deckIds,
    } = body;

    if (!message || !message.trim()) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // OLD SUPABASE AUTH - COMMENTED OUT
    // const supabase = await createAnonClient();
    // const {
    //   data: { user },
    // } = await supabase.auth.getUser();

    const user = await getCurrentUser();
    const userId = user?.id || null;
    let currentChatId = chatId;

    // If no chatId and user is authenticated, create a new chat
    if (!currentChatId && userId) {
      // Generate chat name from first message (truncate to 50 chars)
      const chatName = truncateText(message, 50);
      const newChat = await createChat(userId, chatName);
      currentChatId = newChat.id;
    }

    // Get conversation history: use passed history if available, otherwise load from DB
    let conversationHistory: Message[] = passedHistory || [];

    // If no passed history and chat exists, load from database
    if (conversationHistory.length === 0 && currentChatId) {
      try {
        conversationHistory = await getChatMessages(currentChatId);
      } catch (error) {
        console.warn("Failed to load conversation history:", error);
      }
    }

    console.log(
      `Using chat ${useDecksChat && deckIds.length > 0 ? "decks" : "RAG"}`
    );

    const ragResponse =
      useDecksChat && deckIds.length > 0
        ? await callDecksChat(message, conversationHistory, deckIds)
        : await callRAGChat(message, conversationHistory);

    // Save messages if user is authenticated and chatId exists
    if (userId && currentChatId) {
      try {
        // Save user message
        await saveMessage(currentChatId, "USER", message);

        // Save AI response with metadata
        await saveMessage(currentChatId, "AI", ragResponse.answer, {
          sources: ragResponse.sources,
          used_queries: ragResponse.used_queries,
        });
      } catch (error) {
        console.error("Failed to save messages:", error);
        // Continue even if save fails
      }
    }

    return NextResponse.json({
      answer: ragResponse.answer,
      chatId: currentChatId,
      sources: ragResponse.sources,
      used_queries: ragResponse.used_queries,
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      {
        error: "Failed to process chat message",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const chatId = searchParams.get("chatId");
    const listChats = searchParams.get("list") === "true";

    // OLD SUPABASE AUTH - COMMENTED OUT
    // const supabase = await createAnonClient();
    // const {
    //   data: { user },
    // } = await supabase.auth.getUser();

    const user = await getCurrentUser();

    // If listing chats, return user's chats
    if (listChats) {
      if (!user) {
        return NextResponse.json({ chats: [] });
      }

      const chats = await getUserChats(user.id);
      return NextResponse.json({ chats });
    }

    // Otherwise, get messages for a specific chat
    if (!chatId) {
      return NextResponse.json(
        { error: "chatId is required" },
        { status: 400 }
      );
    }

    const messages = await getChatMessages(chatId);
    return NextResponse.json({ messages });
  } catch (error) {
    console.error("Get chat API error:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch chat data",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const chatId = searchParams.get("chatId");

    if (!chatId) {
      return NextResponse.json(
        { error: "chatId is required" },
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

    await deleteChat(chatId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete chat API error:", error);
    return NextResponse.json(
      {
        error: "Failed to delete chat",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
