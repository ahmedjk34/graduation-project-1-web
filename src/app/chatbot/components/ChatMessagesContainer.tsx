import React, { useEffect, useRef } from "react";
import ChatMessage from "./ChatMessage";
import { Message } from "@/types";
import styles from "@/styles/chat-bot-page.module.css";

interface Props {
  messages: Message[];
}

function ChatMessagesContainer({ messages }: Props) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className={styles.messagesWrapper}>
      {messages.map((msg) => (
        <ChatMessage key={msg.id} role={msg.role} content={msg.content} />
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
}

export default ChatMessagesContainer;
