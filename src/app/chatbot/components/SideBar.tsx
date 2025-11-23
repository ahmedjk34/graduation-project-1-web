"use client";
import React, { useState, useEffect } from "react";
import { FaPlus, FaRegCommentDots, FaBars } from "react-icons/fa";
import styles from "@/styles/chat-bot-page.module.css";
import { Chat } from "@/types";
import axios from "axios";

// TODO: Import and use AuthContext when available
// const { user } = useAuth();

interface SidebarProps {
  currentChatId: string | null;
  onChatSelect: (chatId: string) => void;
  onNewChat: () => void;
}

function Sidebar({ currentChatId, onChatSelect, onNewChat }: SidebarProps) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState(false);

  // TODO: Get user from AuthContext when available
  const user: any = null;

  const handleToggleSidebar = () => setSidebarOpen((open) => !open);

  // Load chats when user is authenticated
  useEffect(() => {
    if (user) {
      setIsLoading(true);
      axios
        .get("/api/chat?list=true")
        .then((response) => {
          if (response.data.chats) {
            setChats(response.data.chats);
          }
        })
        .catch((error) => {
          console.error("Failed to load chats:", error);
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setChats([]);
      setIsLoading(false);
    }
  }, [user]);

  const handleNewChatClick = () => {
    onNewChat();
  };

  return (
    <aside
      className={`${styles.sidebar} ${
        sidebarOpen ? styles.open : styles.closed
      }`}
    >
      <div className={styles.newChatContainer}>
        <button
          onClick={handleNewChatClick}
          className={`${styles.newChatButton} ${
            !sidebarOpen ? styles.collapsed : ""
          }`}
        >
          <FaPlus
            style={{ width: "1.25rem", height: "1.25rem", flexShrink: 0 }}
          />
          {sidebarOpen && <span>New Chat</span>}
        </button>
      </div>

      <div className={styles.separator} />

      <div className={styles.chatHistory}>
        {isLoading ? (
          <div
            style={{
              padding: "1rem",
              textAlign: "center",
              color: "var(--muted)",
            }}
          >
            Loading...
          </div>
        ) : !user ? (
          <div
            style={{
              padding: "1rem",
              textAlign: "center",
              color: "var(--muted)",
              fontSize: "0.875rem",
            }}
          >
            {sidebarOpen && "Sign in to save your chats"}
          </div>
        ) : chats.length === 0 ? (
          <div
            style={{
              padding: "1rem",
              textAlign: "center",
              color: "var(--muted)",
              fontSize: "0.875rem",
            }}
          >
            {sidebarOpen && "No chats yet. Start a new conversation!"}
          </div>
        ) : (
          <nav className={styles.chatNav}>
            {chats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => onChatSelect(chat.id)}
                className={`${styles.chatItem} ${
                  currentChatId === chat.id ? styles.active : ""
                }`}
                title={chat.name}
              >
                <FaRegCommentDots />
                {sidebarOpen && (
                  <span className={styles.chatItemText}>{chat.name}</span>
                )}
              </button>
            ))}
          </nav>
        )}
      </div>

      <div className={styles.separator} />
      <div className={styles.sidebarFooter}>
        <button
          onClick={handleToggleSidebar}
          className={styles.sidebarToggle}
          aria-label="Toggle Sidebar"
        >
          <FaBars />
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
