"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import styles from "@/styles/chat-bot-page.module.css";
import ChatInput from "./components/ChatInput";
import SideBar from "./components/SideBar";
import ChatMessagesContainer from "./components/ChatMessagesContainer";
import AttachmentsModal from "./components/AttachmentsModal";
import { Message } from "@/types";
import { useAuth } from "@/context/AuthContext";

function Page() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([]);
  const [isStreaming, setIsStreaming] = useState(false); // Prevent reload during streaming
  const searchParams = useSearchParams();

  const { user } = useAuth();

  const [chatUser, setChatUser] = useState<any>(null);
  const [username, setUsername] = useState<string>("Guest");

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : "Good evening";

  const loadChatMessages = useCallback(async (chatId: string) => {
    try {
      const response = await fetch(`/api/chat?chatId=${chatId}`);
      if (response.ok) {
        const data = await response.json();
        if (data.messages) {
          setMessages(data.messages);
        }
      }
    } catch (error) {
      console.error("Failed to load chat messages:", error);
    }
  }, []);

  // Load chat messages when chatId changes (but not during streaming)
  useEffect(() => {
    if (isStreaming) return; // Don't reload during active stream

    const chatId = searchParams.get("chatId");
    if (chatId) {
      setCurrentChatId(chatId);
      loadChatMessages(chatId);
    } else {
      setCurrentChatId(null);
      setMessages([]);
    }
  }, [searchParams, loadChatMessages, isStreaming]);

  useEffect(() => {
    if (user) {
      setChatUser(user);
      setUsername(user.full_name ? user.full_name : "Guest");
    } else {
      setChatUser(null);
      setUsername("Guest");
    }
  }, [user]);

  // Handler for sending a message
  const handleSendMessage = async (content: string) => {
    if (!content.trim() || isStreaming) return;

    setIsLoading(true);
    setIsStreaming(true); // Mark that we're streaming

    // Load a temporary user message directly, before the API call for responsiveness
    const tempUserMsg: Message = {
      id: `temp-${Date.now()}`,
      chat_id: currentChatId || "",
      role: "USER",
      content,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    // Create a temporary AI message that will be updated as tokens arrive
    const tempAiMsgId = `temp-ai-${Date.now()}`;
    const tempAiMsg: Message = {
      id: tempAiMsgId,
      chat_id: currentChatId || "",
      role: "AI",
      content: "", // Empty content will show "thinking" indicator
      created_at: new Date().toISOString(),
      metadata: {
        sources: [],
        used_queries: [],
        isThinking: true, // Flag to show thinking indicator
      },
    };
    setMessages((prev) => [...prev, tempAiMsg]);

    try {
      // Pass current messages as conversation history (excluding the temp messages)
      const conversationHistory = messages.filter(
        (msg) => msg.id !== tempUserMsg.id && msg.id !== tempAiMsgId
      );

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chatId: currentChatId,
          message: content,
          conversationHistory: conversationHistory,
          useDecksChat: selectedDeckIds.length > 0,
          deckIds: selectedDeckIds,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Get chatId from response headers
      const newChatId = response.headers.get("X-Chat-Id") || currentChatId;
      if (newChatId && newChatId !== currentChatId) {
        setCurrentChatId(newChatId);
        // Use replaceState instead of pushState to avoid triggering navigation
        window.history.replaceState({}, "", `/chatbot?chatId=${newChatId}`);
      }

      // Process the SSE stream
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is null");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let accumulatedAnswer = "";
      let metadata: {
        sources?: any[];
        used_queries?: string[];
        question?: string;
        deck_ids?: string[];
        total_slides?: number;
      } | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          // Stream ended - convert temp messages to final messages (no flicker!)
          if (accumulatedAnswer) {
            setMessages((prev) =>
              prev.map((msg) => {
                if (msg.id === tempUserMsg.id) {
                  // Convert temp user message to final
                  return {
                    ...msg,
                    id: Date.now().toString(),
                    chat_id: newChatId || currentChatId || "",
                  };
                } else if (msg.id === tempAiMsgId) {
                  // Convert temp AI message to final
                  return {
                    ...msg,
                    id: (Date.now() + 1).toString(),
                    chat_id: newChatId || currentChatId || "",
                    content: accumulatedAnswer,
                    metadata: {
                      ...msg.metadata,
                      sources: metadata?.sources || [],
                      used_queries: metadata?.used_queries || [],
                      isThinking: false,
                    },
                  };
                }
                return msg;
              })
            );
          }
          setIsLoading(false);
          setIsStreaming(false); // Stream ended
          break;
        }

        buffer += decoder.decode(value, { stream: true });

        // SSE events are delimited by double newline (\n\n)
        // Split by \n\n to get complete events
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
              // Non-empty line without prefix = continuation of data
              // This happens when content contains newlines
              dataLines.push(line);
            }
          }

          // Join data lines with \n to reconstruct content with newlines
          const data = dataLines.join("\n");

          if (!data && !eventType) continue;

          if (eventType === "metadata") {
            try {
              metadata = JSON.parse(data);
              // Update AI message with metadata
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === tempAiMsgId
                    ? {
                        ...msg,
                        metadata: {
                          sources: metadata?.sources || [],
                          used_queries: metadata?.used_queries || [],
                        },
                      }
                    : msg
                )
              );
            } catch (e) {
              console.error("Failed to parse metadata:", e);
            }
          } else if (eventType === "done" || data === "[DONE]") {
            // Stream complete - finalize messages without changing IDs (prevents flicker)
            setMessages((prev) =>
              prev.map((msg) => {
                if (msg.id === tempUserMsg.id) {
                  // Update chat_id only (keep same id to prevent remount)
                  return {
                    ...msg,
                    chat_id: newChatId || currentChatId || "",
                  };
                } else if (msg.id === tempAiMsgId) {
                  // Update chat_id and final metadata (keep same id to prevent remount)
                  return {
                    ...msg,
                    chat_id: newChatId || currentChatId || "",
                    metadata: {
                      ...msg.metadata,
                      sources: metadata?.sources || [],
                      used_queries: metadata?.used_queries || [],
                      isThinking: false,
                    },
                  };
                }
                return msg;
              })
            );
            setIsLoading(false);
            setIsStreaming(false);
            return;
          } else if (eventType === "error") {
            setIsStreaming(false); // Stream ended with error
            throw new Error(data);
          } else if (data && data !== "[DONE]") {
            // Regular data event (token) - data is JSON encoded to preserve newlines
            let decodedData = data;
            try {
              // Parse JSON to get the actual content with newlines preserved
              decodedData = JSON.parse(data);
            } catch {
              // If not valid JSON, use as-is (fallback for non-JSON data)
              decodedData = data;
            }
            accumulatedAnswer += decodedData;
            // Update AI message content incrementally and remove thinking flag
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === tempAiMsgId
                  ? {
                      ...msg,
                      content: accumulatedAnswer,
                      metadata: {
                        ...msg.metadata,
                        isThinking: false,
                      },
                    }
                  : msg
              )
            );
          }
        }
      }
    } catch (err) {
      // Remove temp messages and show error
      setMessages((prev) => {
        const filtered = prev.filter(
          (msg) => msg.id !== tempUserMsg.id && msg.id !== tempAiMsgId
        );
        return [
          ...filtered,
          {
            id: Date.now().toString(),
            chat_id: currentChatId || "",
            role: "USER",
            content,
            created_at: new Date().toISOString(),
          },
          {
            id: (Date.now() + 1).toString(),
            chat_id: currentChatId || "",
            role: "AI",
            content:
              "Sorry, I couldn't process your request. Please try again.",
            created_at: new Date().toISOString(),
          },
        ];
      });
      console.error("Failed to send message:", err);
      setIsLoading(false);
      setIsStreaming(false); // Stream ended with error
    }
  };

  // Handle chat selection from sidebar
  const handleChatSelect = (chatId: string) => {
    setCurrentChatId(chatId);
    window.history.pushState({}, "", `/chatbot?chatId=${chatId}`);
    loadChatMessages(chatId);
  };

  // Handle new chat creation
  const handleNewChat = () => {
    setCurrentChatId(null);
    setMessages([]);
    window.history.pushState({}, "", "/chatbot");
  };

  const hasMessages = messages.length > 0;

  return (
    <div className={styles.sidebarLayout}>
      <SideBar
        currentChatId={currentChatId}
        onChatSelect={handleChatSelect}
        onNewChat={handleNewChat}
      />
      <div className={styles.mainContent}>
        <div
          className={`${styles.chatPage} ${
            hasMessages ? styles.hasMessages : ""
          }`}
        >
          <div className={styles.chatContainer}>
            <div
              className={`${styles.chatHeader} ${
                hasMessages ? styles.hidden : ""
              }`}
            >
              <h1>
                {greeting}, {username}!
              </h1>
              <p>
                Hi! I'm your AI circuit assistant. I can help you design
                circuits, troubleshoot issues, suggest components, and optimize
                your designs. What would you like to build today?
              </p>
            </div>

            {hasMessages && <ChatMessagesContainer messages={messages} />}

            <ChatInput
              onSend={handleSendMessage}
              disabled={isLoading}
              onOpenAttachments={() => setAttachmentsOpen(true)}
              attachmentCount={selectedDeckIds.length}
            />
          </div>
        </div>
      </div>

      <AttachmentsModal
        open={attachmentsOpen}
        onClose={() => setAttachmentsOpen(false)}
        selectedDeckIds={selectedDeckIds}
        onChangeSelectedDeckIds={setSelectedDeckIds}
      />
    </div>
  );
}

export default Page;
