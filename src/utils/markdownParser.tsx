import React from "react";

// This function parses GitHub-flavored Markdown (.md) format into JSX
// Reference: https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax

// Supported Syntax:
// 1. Headings:
//    # Heading 1
//    ## Heading 2
//    ### Heading 3
// 2. Text Styling:
//    **Bold text** or __Bold text__
//    *Italic text* or _Italic text_
//    ***Bold and italic*** or ___Bold and italic___
//    ~~Strikethrough~~
//    <sub>Subscript</sub>
//    <sup>Superscript</sup>
//    <ins>Underline</ins>
// 3. Lists:
//    Unordered: - Item
//    Ordered: 1. Item
// 4. Links and Images:
//    [Link text](https://example.com)
//    ![Image alt text](https://example.com/image.jpg)
// 5. Code:
//    Inline: `code`
//    Block: ```\ncode block\n```
// 6. Blockquotes:
//    > Quoted text

export function parseMarkdownToJSX(markdown: string): React.ReactNode {
  const lines = markdown.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Headings
    if (line.startsWith("### ")) {
      elements.push(<h3 key={i}>{parseInline(line.slice(4))}</h3>);
    } else if (line.startsWith("## ")) {
      elements.push(<h2 key={i}>{parseInline(line.slice(3))}</h2>);
    } else if (line.startsWith("# ")) {
      elements.push(<h1 key={i}>{parseInline(line.slice(2))}</h1>);
    }
    // Code blocks
    else if (line.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      elements.push(
        <pre key={i}>
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
    }
    // Unordered lists
    else if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].startsWith("- ")) {
        items.push(lines[i].slice(2));
        i++;
      }
      elements.push(
        <ul key={i}>
          {items.map((item, idx) => (
            <li key={idx}>{parseInline(item)}</li>
          ))}
        </ul>
      );
      i--;
    }
    // Ordered lists
    else if (/^\d+\. /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\. /, ""));
        i++;
      }
      elements.push(
        <ol key={i}>
          {items.map((item, idx) => (
            <li key={idx}>{parseInline(item)}</li>
          ))}
        </ol>
      );
      i--;
    }
    // Blockquotes
    else if (line.startsWith("> ")) {
      elements.push(
        <blockquote key={i}>{parseInline(line.slice(2))}</blockquote>
      );
    }
    // Empty lines
    else if (line.trim() === "") {
      elements.push(<br key={i} />);
    }
    // Regular paragraph
    else {
      elements.push(<p key={i}>{parseInline(line)}</p>);
    }

    i++;
  }

  return <>{elements}</>;
}

// Parse inline markdown (bold, italic, links, images, code, etc.)
function parseInline(text: string): React.ReactNode {
  const tokens: React.ReactNode[] = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    let matched = false;

    // Images (must come before links)
    const imgMatch = remaining.match(/^!\[([^\]]*)\]\(([^)]+)\)/);
    if (imgMatch) {
      tokens.push(<img key={key++} src={imgMatch[2]} alt={imgMatch[1]} />);
      remaining = remaining.slice(imgMatch[0].length);
      matched = true;
    }

    // Links
    if (!matched) {
      const linkMatch = remaining.match(/^\[([^\]]+)\]\(([^)]+)\)/);
      if (linkMatch) {
        tokens.push(
          <a key={key++} href={linkMatch[2]}>
            {linkMatch[1]}
          </a>
        );
        remaining = remaining.slice(linkMatch[0].length);
        matched = true;
      }
    }

    // Bold and italic ***text***
    if (!matched && remaining.startsWith("***")) {
      const endIdx = remaining.indexOf("***", 3);
      if (endIdx !== -1) {
        tokens.push(
          <strong key={key++}>
            <em>{remaining.slice(3, endIdx)}</em>
          </strong>
        );
        remaining = remaining.slice(endIdx + 3);
        matched = true;
      }
    }

    // Bold **text** or __text__
    if (
      !matched &&
      (remaining.startsWith("**") || remaining.startsWith("__"))
    ) {
      const delimiter = remaining.slice(0, 2);
      const endIdx = remaining.indexOf(delimiter, 2);
      if (endIdx !== -1) {
        tokens.push(<strong key={key++}>{remaining.slice(2, endIdx)}</strong>);
        remaining = remaining.slice(endIdx + 2);
        matched = true;
      }
    }

    // Strikethrough ~~text~~
    if (!matched && remaining.startsWith("~~")) {
      const endIdx = remaining.indexOf("~~", 2);
      if (endIdx !== -1) {
        tokens.push(<del key={key++}>{remaining.slice(2, endIdx)}</del>);
        remaining = remaining.slice(endIdx + 2);
        matched = true;
      }
    }

    // Italic *text* or _text_
    if (!matched && (remaining.startsWith("*") || remaining.startsWith("_"))) {
      const delimiter = remaining[0];
      const endIdx = remaining.indexOf(delimiter, 1);
      if (endIdx !== -1) {
        tokens.push(<em key={key++}>{remaining.slice(1, endIdx)}</em>);
        remaining = remaining.slice(endIdx + 1);
        matched = true;
      }
    }

    // Inline code `text`
    if (!matched && remaining.startsWith("`")) {
      const endIdx = remaining.indexOf("`", 1);
      if (endIdx !== -1) {
        tokens.push(<code key={key++}>{remaining.slice(1, endIdx)}</code>);
        remaining = remaining.slice(endIdx + 1);
        matched = true;
      }
    }

    // Subscript <sub>text</sub>
    if (!matched && remaining.startsWith("<sub>")) {
      const endIdx = remaining.indexOf("</sub>");
      if (endIdx !== -1) {
        tokens.push(<sub key={key++}>{remaining.slice(5, endIdx)}</sub>);
        remaining = remaining.slice(endIdx + 6);
        matched = true;
      }
    }

    // Superscript <sup>text</sup>
    if (!matched && remaining.startsWith("<sup>")) {
      const endIdx = remaining.indexOf("</sup>");
      if (endIdx !== -1) {
        tokens.push(<sup key={key++}>{remaining.slice(5, endIdx)}</sup>);
        remaining = remaining.slice(endIdx + 6);
        matched = true;
      }
    }

    // Underline <ins>text</ins>
    if (!matched && remaining.startsWith("<ins>")) {
      const endIdx = remaining.indexOf("</ins>");
      if (endIdx !== -1) {
        tokens.push(<ins key={key++}>{remaining.slice(5, endIdx)}</ins>);
        remaining = remaining.slice(endIdx + 6);
        matched = true;
      }
    }

    // No match, add the character and continue
    if (!matched) {
      tokens.push(remaining[0]);
      remaining = remaining.slice(1);
    }
  }

  return <>{tokens}</>;
}
