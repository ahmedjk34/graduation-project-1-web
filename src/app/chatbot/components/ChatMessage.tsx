import styles from "@/styles/chat-bot-page.module.css";
import { FaRobot, FaUser } from "react-icons/fa";

interface Props {
  role: "USER" | "AI";
  content: string;
}

function ChatMessage({ role, content }: Props) {
  if (role === "USER") {
    return (
      <div className={`${styles.userRow}`}>
        <div className={styles.userBubble}>{content}</div>
        <div className={styles.userIcon}>
          <FaUser />
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.aiRow}`}>
      <div className={styles.aiIcon}>
        <FaRobot className={styles.aiSvg} />
      </div>
      <div className={styles.aiBubble}>{content}</div>
    </div>
  );
}

export default ChatMessage;
