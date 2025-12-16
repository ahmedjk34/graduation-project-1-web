"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import styles from "@/styles/chat-bot-page.module.css";
import ChatInput from "./components/ChatInput";
import SideBar from "./components/SideBar";
import ChatMessagesContainer from "./components/ChatMessagesContainer";
import AttachmentsModal from "./components/AttachmentsModal";
import { Message } from "@/types";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";

function Page() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([]);
  const searchParams = useSearchParams();

  const { user } = useAuth();

  const [chatUser, setChatUser] = useState<any>(null);
  const [username, setUsername] = useState<string>("Guest");

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : "Good evening";

  const loadChatMessages = useCallback(async (chatId: string) => {
    try {
      const response = await axios.get(`/api/chat?chatId=${chatId}`);
      if (response.data.messages) {
        setMessages(response.data.messages);
      }
    } catch (error) {
      console.error("Failed to load chat messages:", error);
    }
  }, []);

  // Load chat messages when chatId changes
  useEffect(() => {
    const chatId = searchParams.get("chatId");
    if (chatId) {
      setCurrentChatId(chatId);
      loadChatMessages(chatId);
    } else {
      setCurrentChatId(null);
      setMessages([]);
    }
  }, [searchParams, loadChatMessages]);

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
    if (!content.trim()) return;

    setIsLoading(true);

    // Load a temporary user message directly, before the API call for responsiveness
    const tempUserMsg: Message = {
      id: `temp-${Date.now()}`,
      chat_id: currentChatId || "",
      role: "USER",
      content,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      // Pass current messages as conversation history (excluding the temp message)
      const conversationHistory = messages.filter(
        (msg) => msg.id !== tempUserMsg.id
      );

      const response = await axios.post("/api/chat", {
        chatId: currentChatId,
        message: content,
        conversationHistory: conversationHistory,
        useDecksChat: selectedDeckIds.length > 0,
        deckIds: selectedDeckIds,
      });

      const {
        answer,
        chatId: newChatId,
        sources,
        used_queries,
      } = response.data;

      // Update chatId if a new chat was created
      if (newChatId && newChatId !== currentChatId) {
        setCurrentChatId(newChatId);
        // Update URL without page reload
        window.history.pushState({}, "", `/chatbot?chatId=${newChatId}`);
      }

      // Replace temp message and add AI response
      setMessages((prev) => {
        const filtered = prev.filter((msg) => msg.id !== tempUserMsg.id);
        return [
          ...filtered,
          {
            id: Date.now().toString(),
            chat_id: newChatId || currentChatId || "",
            role: "USER",
            content,
            created_at: new Date().toISOString(),
          },
          {
            id: (Date.now() + 1).toString(),
            chat_id: newChatId || currentChatId || "",
            role: "AI",
            content: answer,
            created_at: new Date().toISOString(),
            metadata: {
              sources: sources || [],
              used_queries: used_queries || [],
            },
          },
        ];
      });
    } catch (err) {
      // Remove temp message and show error
      setMessages((prev) => {
        const filtered = prev.filter((msg) => msg.id !== tempUserMsg.id);
        return [
          ...filtered,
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
    } finally {
      setIsLoading(false);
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
