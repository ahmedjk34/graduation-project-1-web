import React from "react";
import styles from "@/styles/chat-bot-page.module.css";
import ChatInput from "./components/ChatInput";
import SideBar from "./components/SideBar";

type Props = {};

function page({}: Props) {
  const userName = "Ahmed"; // replace with actual user data upon auth implementation
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : "Good evening";

  return (
    <div className={styles.sidebarLayout}>
      {/* SIDEBAR */}
      <SideBar />

      {/* MAIN CONTENT */}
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
            <ChatInput />
          </div>
        </div>
      </div>
    </div>
  );
}

export default page;
