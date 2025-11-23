import styles from "@/styles/chat-bot-page.module.css";
import { FaRobot, FaUser, FaFilePdf } from "react-icons/fa";
import { parseMarkdownToJSX } from "@/utils/markdownParser";
import { Message } from "@/types";

interface Props {
  message: Message;
}

function ChatMessage({ message }: Props) {
  const { role, content, metadata } = message;
  const allSources = metadata?.sources || [];

  // BUG FIX : Deduplicate sources (same file + page) and limit to top 5
  const uniqueSources = allSources.reduce((acc: typeof allSources, source) => {
    const key = `${source.source}-${source.page}`;
    if (!acc.find((s) => `${s.source}-${s.page}` === key)) {
      acc.push(source);
    }
    return acc;
  }, []);

  // Limit to top 5 sources per message
  const sources = uniqueSources.slice(0, 5);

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
      <div className={styles.aiBubble}>
        <div>{parseMarkdownToJSX(content)}</div>
        {sources.length > 0 && (
          <div
            style={{
              marginTop: "1rem",
              paddingTop: "1rem",
              borderTop: "1px solid var(--border)",
              fontSize: "0.875rem",
              color: "var(--muted)",
            }}
          >
            <div style={{ marginBottom: "0.5rem", fontWeight: 500 }}>
              Sources:
              {uniqueSources.length > 5 && (
                <span
                  style={{
                    marginLeft: "0.5rem",
                    fontSize: "0.75rem",
                    fontWeight: 400,
                    color: "var(--muted)",
                  }}
                >
                  (showing top 5 of {uniqueSources.length})
                </span>
              )}
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "0.5rem",
              }}
            >
              {sources.map((source, index) => (
                <div
                  key={index}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    padding: "0.25rem 0.5rem",
                    backgroundColor: "var(--card)",
                    borderRadius: "0.25rem",
                    fontSize: "0.75rem",
                  }}
                  title={`${source.source} - Page ${source.page}`}
                >
                  <FaFilePdf style={{ fontSize: "0.75rem" }} />
                  <span>
                    {source.source} (p. {source.page})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatMessage;
