"use client";
import React, { useState } from "react";
import styles from "@/styles/chat-bot-page.module.css";
import ChatInput from "./components/ChatInput";
import SideBar from "./components/SideBar";
import ChatMessagesContainer from "./components/ChatMessagesContainer";
import { Message } from "@/types";
import { callGeneralLLM } from "@/services/aiService";

function Page() {
  const [messages, setMessages] = useState<Message[]>([]);
  const userName = "Ahmed";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : "Good evening";

  // Handler for sending a message
  const handleSendMessage = async (content: string) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "USER",
      content,
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const answer = await callGeneralLLM(content);
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "AI",
        content: answer,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "AI",
        content: "Sorry, I couldn't process your request.",
      };
      setMessages((prev) => [...prev, aiMsg]);
    }
  };

  const hasMessages = messages.length > 0;

  return (
    <div className={styles.sidebarLayout}>
      <SideBar />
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
                {greeting}, {userName}!
              </h1>
              <p>
                Hi! I'm your AI circuit assistant. I can help you design
                circuits, troubleshoot issues, suggest components, and optimize
                your designs. What would you like to build today?
              </p>
            </div>

            {hasMessages && <ChatMessagesContainer messages={messages} />}

            <ChatInput onSend={handleSendMessage} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Page;
