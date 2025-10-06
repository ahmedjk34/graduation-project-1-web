"use client";
import React, { useState } from "react";
import styles from "@/styles/chat-bot-page.module.css";
import { BsSend } from "react-icons/bs";

type Props = {};

function ChatInput({}: Props) {
  const [prompt, setPrompt] = useState("");
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    //we will hook this to the ui api service later
  }
  return (
    <form onSubmit={handleSubmit} className={styles.chatInputForm}>
      <input
        className={styles.chatInput}
        type="text"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Ask about circuits, components, or design..."
      />
      <button type="submit" className={styles.sendButton}>
        <BsSend />
      </button>
    </form>
  );
}

export default ChatInput;
