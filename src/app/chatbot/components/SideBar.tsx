"use client";
import React, { useState } from "react";
import { FaPlus, FaRegCommentDots, FaBars, FaTimes } from "react-icons/fa";
import styles from "@/styles/chat-bot-page.module.css";
import { Chat } from "@/types";

const dummyData: Chat[] = [
  {
    id: "1",
    name: "Getting Started with React",
    timestamp: Date.now() - 86400000,
  },
  {
    id: "2",
    name: "Next.js Best Practices",
    timestamp: Date.now() - 172800000,
  },
  {
    id: "3",
    name: "TypeScript Tips and Tricks",
    timestamp: Date.now() - 259200000,
  },
  {
    id: "4",
    name: "Building a Chat Application",
    timestamp: Date.now() - 345600000,
  },
];

function Sidebar() {
  const [chats, setChats] = useState<Chat[]>(dummyData);
  const [currentChatId, setCurrentChatId] = useState<string>("1");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);

  const handleToggleSidebar = () => setSidebarOpen((open) => !open);

  const handleNewChat = () => {
    const newChat: Chat = {
      id: Date.now().toString(),
      name: `New Chat ${chats.length + 1}`,
      timestamp: Date.now(),
    };
    setChats([newChat, ...chats]);
    setCurrentChatId(newChat.id);
  };

  const currentChat = chats.find((chat) => chat.id === currentChatId);

  return (
    <aside
      className={`${styles.sidebar} ${
        sidebarOpen ? styles.open : styles.closed
      }`}
    >
      <div className={styles.newChatContainer}>
        <button
          onClick={handleNewChat}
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
        <nav className={styles.chatNav}>
          {chats.map((chat) => (
            <button
              key={chat.id}
              onClick={() => setCurrentChatId(chat.id)}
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
