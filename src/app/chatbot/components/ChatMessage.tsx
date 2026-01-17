import styles from "@/styles/chat-bot-page.module.css";
import { FaRobot, FaUser, FaFilePdf } from "react-icons/fa";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { Message, RAGSource } from "@/types";

interface Props {
  message: Message;
}

function ChatMessage({ message }: Props) {
  const { role, content, metadata } = message;
  const allSources = metadata?.sources || [];

  // Deduplicate sources based on type and limit to top 5
  const uniqueSources = allSources.reduce((acc: RAGSource[], source: RAGSource) => {
    let key: string;
    if (source.chunk_type === "slide") {
      // Slide chunk: deduplicate by deck_id + slide_number
      key = `${source.source}-slide-${source.slide_number}`;
    } else if (source.chunk_type === "window") {
      // Window chunk: deduplicate by deck_id + start_slide + end_slide
      key = `${source.source}-window-${source.start_slide}-${source.end_slide}`;
    } else {
      // Page chunk: deduplicate by source + page
      key = `${source.source}-page-${source.page}`;
    }
    if (
      !acc.find((s: RAGSource) => {
        if (s.chunk_type === "slide") {
          return `${s.source}-slide-${s.slide_number}` === key;
        } else if (s.chunk_type === "window") {
          return `${s.source}-window-${s.start_slide}-${s.end_slide}` === key;
        } else {
          return `${s.source}-page-${s.page}` === key;
        }
      })
    ) {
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

  const isThinking = metadata?.isThinking && !content;

  return (
    <div className={`${styles.aiRow}`}>
      <div className={styles.aiIcon}>
        <FaRobot className={styles.aiSvg} />
      </div>
      <div className={styles.aiBubble}>
        {isThinking ? (
          <div className={styles.thinkingIndicator}>
            <span className={styles.thinkingDot}></span>
            <span className={styles.thinkingDot}></span>
            <span className={styles.thinkingDot}></span>
            <span style={{ marginLeft: "0.5rem", color: "var(--muted)" }}>
              Thinking...
            </span>
          </div>
        ) : (
          <>
            <div className={styles.markdownContent}>
              {/* Render content as GitHub Flavored Markdown */}
              {content ? (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeSanitize]}
                >
                  {content}
                </ReactMarkdown>
              ) : null}
            </div>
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
                  {sources.map((source: RAGSource, index: number) => {
                    let title: string;
                    let displayText: string;

                    if (source.chunk_type === "slide") {
                      title = `${source.source} - Slide ${source.slide_number}${
                        source.slide_title ? `: ${source.slide_title}` : ""
                      }`;
                      displayText = `${source.source} (slide ${source.slide_number})`;
                    } else if (source.chunk_type === "window") {
                      title = `${source.source} - Slides ${source.start_slide}-${source.end_slide}`;
                      displayText = `${source.source} (slides ${source.start_slide}-${source.end_slide})`;
                    } else {
                      // Page chunk (default)
                      title = `${source.source} - Page ${source.page}`;
                      displayText = `${source.source} (p. ${source.page})`;
                    }

                    return (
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
                        title={title}
                      >
                        <FaFilePdf style={{ fontSize: "0.75rem" }} />
                        <span>{displayText}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default ChatMessage;
