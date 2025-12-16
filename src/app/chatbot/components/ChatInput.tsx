"use client";
import React, { useState } from "react";
import styles from "@/styles/chat-bot-page.module.css";
import { BsSend } from "react-icons/bs";
import { FaPaperclip } from "react-icons/fa";

interface Props {
  onSend?: (message: string) => void;
  disabled?: boolean;
  onOpenAttachments?: () => void;
  attachmentCount?: number;
}

const ChatInput: React.FC<Props> = ({
  onSend,
  disabled = false,
  onOpenAttachments,
  attachmentCount = 0,
}) => {
  const [prompt, setPrompt] = useState("");
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || disabled) return;
    if (onSend) onSend(prompt.trim());
    setPrompt("");
  }
  return (
    <form onSubmit={handleSubmit} className={styles.chatInputForm}>
      <div className={styles.chatInputContainer}>
        <button
          type="button"
          onClick={onOpenAttachments}
          className={styles.attachmentButton}
          disabled={disabled}
          aria-label="Open attachments"
          title="Attachments"
        >
          <FaPaperclip />
          {attachmentCount > 0 && (
            <span className={styles.attachmentBadge}>{attachmentCount}</span>
          )}
        </button>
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
      </div>
    </form>
  );
};

export default ChatInput;
