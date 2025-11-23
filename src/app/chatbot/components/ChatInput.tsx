"use client";
import React, { useState } from "react";
import styles from "@/styles/chat-bot-page.module.css";
import { BsSend } from "react-icons/bs";

interface Props {
  onSend?: (message: string) => void;
  disabled?: boolean;
}

const ChatInput: React.FC<Props> = ({ onSend, disabled = false }) => {
  const [prompt, setPrompt] = useState("");
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || disabled) return;
    if (onSend) onSend(prompt.trim());
    setPrompt("");
  }
  return (
    <form onSubmit={handleSubmit} className={styles.chatInputForm}>
      <input
        className={styles.chatInput}
        type="text"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Ask about circuits, components, or design..."
        disabled={disabled}
      />
      <button type="submit" className={styles.sendButton} disabled={disabled}>
        <BsSend />
      </button>
    </form>
  );
};

export default ChatInput;
