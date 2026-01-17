import { NextRequest, NextResponse } from "next/server";
// OLD SUPABASE AUTH - COMMENTED OUT
// import { createAnonClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/session";
import {
  callDecksChatStream,
  callRAGChatStream,
  callGeneralLLMStream,
} from "@/services/aiService";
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
    let chatJustCreated = false;

    // If no chatId and user is authenticated, create a new chat
    if (!currentChatId && userId) {
      // Generate chat name from first message (truncate to 50 chars)
      const chatName = truncateText(message, 50);
      const newChat = await createChat(userId, chatName);
      currentChatId = newChat.id;
      chatJustCreated = true;
    }

    // Get conversation history: prefer passed history from frontend state
    // Fallback to DB only if: no history passed AND chat exists AND chat wasn't just created
    let conversationHistory: Message[] = passedHistory || [];

    // Fallback: Only load from DB if frontend didn't send history and chat exists (and wasn't just created)
    if (conversationHistory.length === 0 && currentChatId && !chatJustCreated) {
      try {
        conversationHistory = await getChatMessages(currentChatId);
      } catch (error) {
        console.warn("Failed to load conversation history from DB:", error);
      }
    }

    console.log(
      `Using chat ${useDecksChat && deckIds.length > 0 ? "decks" : "RAG"}`
    );

    // Determine session_id: for signed-in users, use chatId; for anonymous users, let backend auto-generate
    const sessionId = userId && currentChatId ? currentChatId : undefined;

    // Get the streaming response from the backend
    let stream: ReadableStream<Uint8Array>;
    try {
      stream =
        useDecksChat && deckIds.length > 0
          ? await callDecksChatStream(message, conversationHistory, deckIds, sessionId)
          : await callRAGChatStream(message, conversationHistory, 5, true, sessionId);
    } catch (error) {
      // Fallback to general LLM if RAG/decks chat fails
      console.warn(
        "RAG/decks chat failed, falling back to general LLM:",
        error
      );
      stream = await callGeneralLLMStream(message, conversationHistory, sessionId);
    }

    // Create a transform stream to accumulate the response for saving
    let accumulatedAnswer = "";
    let metadata: {
      sources?: any[];
      used_queries?: string[];
      question?: string;
      deck_ids?: string[];
      total_slides?: number;
    } | null = null;

    const transformStream = new TransformStream({
      async transform(chunk, controller) {
        controller.enqueue(chunk);
      },
    });

    const writer = transformStream.writable.getWriter();
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    // Process the stream asynchronously
    (async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            // Stream ended - save messages if we have content
            if (userId && currentChatId && accumulatedAnswer) {
              try {
                await saveMessage(currentChatId, "USER", message);
                await saveMessage(
                  currentChatId,
                  "AI",
                  accumulatedAnswer,
                  {
                    sources: metadata?.sources || [],
                    used_queries: metadata?.used_queries || [],
                  }
                );
              } catch (error) {
                console.error("Failed to save messages:", error);
              }
            }
            await writer.close();
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          
          // SSE events are delimited by double newline (\n\n)
          // Split by \n\n to preserve newlines WITHIN content
          const events = buffer.split("\n\n");
          buffer = events.pop() || ""; // Keep incomplete event in buffer

          for (const event of events) {
            if (!event.trim()) continue; // Skip empty events

            const lines = event.split("\n");
            let eventType = "";
            const dataLines: string[] = [];

            for (const line of lines) {
              if (line.startsWith("event: ")) {
                eventType = line.substring(7).trim();
              } else if (line.startsWith("data: ")) {
                // Content after "data: "
                dataLines.push(line.substring(6));
              } else if (line.startsWith("id: ") || line.startsWith("retry: ")) {
                // Skip id and retry fields
              } else if (line) {
                // Non-empty line without prefix = continuation of data (content has newlines)
                dataLines.push(line);
              }
            }

            // Join data lines with \n to reconstruct content WITH newlines
            const data = dataLines.join("\n");

            if (!data && !eventType) continue;

            if (eventType === "metadata") {
              try {
                metadata = JSON.parse(data);
              } catch (e) {
                console.error("Failed to parse metadata:", e);
              }
              // Forward metadata to client
              await writer.write(
                new TextEncoder().encode(`event: metadata\ndata: ${data}\n\n`)
              );
            } else if (eventType === "done" || data === "[DONE]") {
              await writer.write(
                new TextEncoder().encode(`event: done\ndata: [DONE]\n\n`)
              );
              // Save messages after stream completes
              if (userId && currentChatId && accumulatedAnswer) {
                try {
                  await saveMessage(currentChatId, "USER", message);
                  await saveMessage(
                    currentChatId,
                    "AI",
                    accumulatedAnswer,
                    {
                      sources: metadata?.sources || [],
                      used_queries: metadata?.used_queries || [],
                    }
                  );
                } catch (error) {
                  console.error("Failed to save messages:", error);
                }
              }
              await writer.close();
              return;
            } else if (eventType === "error") {
              await writer.write(
                new TextEncoder().encode(`event: error\ndata: ${data}\n\n`)
              );
            } else if (data && data !== "[DONE]") {
              // Regular data event (token)
              // Backend already JSON-encodes the content, so we need to decode it
              // to accumulate the actual text, then pass through as-is to frontend
              let decodedContent = data;
              try {
                decodedContent = JSON.parse(data);
              } catch {
                // If not valid JSON, use as-is
              }
              accumulatedAnswer += decodedContent;
              // Forward the JSON-encoded data as-is (backend already encoded it)
              await writer.write(
                new TextEncoder().encode(`data: ${data}\n\n`)
              );
            }
          }
        }
      } catch (error) {
        console.error("Stream processing error:", error);
        try {
          await writer.write(
            new TextEncoder().encode(
              `event: error\ndata: ${JSON.stringify({ error: String(error) })}\n\n`
            )
          );
          await writer.close();
        } catch (closeError) {
          console.error("Error closing writer:", closeError);
        }
      }
    })();

    // Return the stream with proper headers
    return new Response(transformStream.readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "X-Chat-Id": currentChatId || "",
      },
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
