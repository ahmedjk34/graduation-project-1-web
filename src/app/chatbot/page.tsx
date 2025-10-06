"use client";
import React, { useState } from "react";
import styles from "@/styles/chat-bot-page.module.css";
import ChatInput from "./components/ChatInput";
import SideBar from "./components/SideBar";
import ChatMessagesContainer from "./components/ChatMessagesContainer";
import { Message } from "@/types";

function Page() {
  const [messages, setMessages] = useState<Message[]>([]);
  const userName = "Ahmed";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : "Good evening";

  // Handler for sending a message
  const handleSendMessage = (content: string) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "USER",
      content,
    };
    setMessages((prev) => [...prev, userMsg]);

    // temp AI response simulation
    setTimeout(() => {
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "AI",
        content:
          "I understand you want to build that circuit. Let me analyze the requirements and suggest the optimal components and configuration for your design.",
      };
      setMessages((prev) => [...prev, aiMsg]);
    }, 1000);
  };

  return (
    <div className={styles.sidebarLayout}>
      <SideBar />
      <div className={styles.mainContent}>
        <div className={styles.chatPage}>
          <div className={styles.chatContainer}>
            <div className={styles.chatHeader}>
              <h1>
                {greeting}, {userName}!
              </h1>
              <p>
                Hi! I'm your AI circuit assistant. I can help you design
                circuits, troubleshoot issues, suggest components, and optimize
                your designs. What would you like to build today?
              </p>
            </div>
            {/* Chat Messages Section */}
            <ChatMessagesContainer messages={messages} />
            {/* Chat Input */}
            <ChatInput onSend={handleSendMessage} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Page;
