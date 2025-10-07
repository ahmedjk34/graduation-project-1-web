import styles from "@/styles/chat-bot-page.module.css";
import { FaRobot, FaUser } from "react-icons/fa";
import { parseMarkdownToJSX } from "@/utils/markdownParser";

interface Props {
  role: "USER" | "AI";
  content: string;
}

const testMarkdown = `
# Heading 1
## Heading 2
### Heading 3

Regular paragraph with **bold**, *italic*, ***bold and italic***, __bold__, _italic_, ___bold and italic___, ~~strikethrough~~, <sub>subscript</sub>, <sup>superscript</sup>, and <ins>underline</ins>.

Inline code: \`const x = 42;\`

A [GitHub link](https://github.com/).

![Test image](https://via.placeholder.com/50x20.png?text=Img)

- Unordered list item 1
- Unordered list item 2

1. Ordered item one
2. Ordered item two

> This is a blockquote.

\`\`\`
function helloWorld() {
  console.log("Hello, world!");
}
\`\`\`

End of test message.
`;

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
      <div className={styles.aiBubble}>{parseMarkdownToJSX(testMarkdown)}</div>
      {/* <div className={styles.aiBubble}>{parseMarkdownToJSX(content)}</div> */}
    </div>
  );
}

export default ChatMessage;
