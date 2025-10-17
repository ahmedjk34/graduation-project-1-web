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
  let blockKey = 0; // ensures unique keys per block-level element

  while (i < lines.length) {
    const line = lines[i];

    // Headings
    if (line.startsWith("### ")) {
      elements.push(
        <h3 key={`h3-${blockKey}`}>
          {parseInline(line.slice(4), `h3-${blockKey}`)}
        </h3>
      );
      blockKey++;
    } else if (line.startsWith("## ")) {
      elements.push(
        <h2 key={`h2-${blockKey}`}>
          {parseInline(line.slice(3), `h2-${blockKey}`)}
        </h2>
      );
      blockKey++;
    } else if (line.startsWith("# ")) {
      elements.push(
        <h1 key={`h1-${blockKey}`}>
          {parseInline(line.slice(2), `h1-${blockKey}`)}
        </h1>
      );
      blockKey++;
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
        <pre key={`pre-${blockKey}`}>
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      blockKey++;
    }
    // Unordered lists
    else if (line.startsWith("- ")) {
      const items: string[] = [];
      let listStart = i;
      while (i < lines.length && lines[i].startsWith("- ")) {
        items.push(lines[i].slice(2));
        i++;
      }
      elements.push(
        <ul key={`ul-${blockKey}`}>
          {items.map((item, idx) => (
            <li key={`ul-${blockKey}-li-${idx}`}>
              {parseInline(item, `ul-${blockKey}-li-${idx}`)}
            </li>
          ))}
        </ul>
      );
      blockKey++;
      i--; // because of extra i++ at the end of loop
    }
    // Ordered lists
    else if (/^\d+\. /.test(line)) {
      const items: string[] = [];
      let listStart = i;
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\. /, ""));
        i++;
      }
      elements.push(
        <ol key={`ol-${blockKey}`}>
          {items.map((item, idx) => (
            <li key={`ol-${blockKey}-li-${idx}`}>
              {parseInline(item, `ol-${blockKey}-li-${idx}`)}
            </li>
          ))}
        </ol>
      );
      blockKey++;
      i--;
    }
    // Blockquotes
    else if (line.startsWith("> ")) {
      elements.push(
        <blockquote key={`bq-${blockKey}`}>
          {parseInline(line.slice(2), `bq-${blockKey}`)}
        </blockquote>
      );
      blockKey++;
    }
    // Empty lines
    else if (line.trim() === "") {
      elements.push(<br key={`br-${blockKey}`} />);
      blockKey++;
    }
    // Regular paragraph
    else {
      elements.push(
        <p key={`p-${blockKey}`}>{parseInline(line, `p-${blockKey}`)}</p>
      );
      blockKey++;
    }

    i++;
  }

  return <>{elements}</>;
}

// Parse inline markdown (bold, italic, links, images, code, etc.)
// Pass a baseKey to ensure uniqueness across multiple parses in the same render
function parseInline(text: string, baseKey: string): React.ReactNode {
  const tokens: React.ReactNode[] = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    let matched = false;

    // Images (must come before links)
    const imgMatch = remaining.match(/^!\[([^\]]*)\]\(([^)]+)\)/);
    if (imgMatch) {
      tokens.push(
        <img
          key={`${baseKey}-img-${key++}`}
          src={imgMatch[2]}
          alt={imgMatch[1]}
        />
      );
      remaining = remaining.slice(imgMatch[0].length);
      matched = true;
    }

    // Links
    if (!matched) {
      const linkMatch = remaining.match(/^\[([^\]]+)\]\(([^)]+)\)/);
      if (linkMatch) {
        tokens.push(
          <a key={`${baseKey}-a-${key++}`} href={linkMatch[2]}>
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
          <strong key={`${baseKey}-b-i-${key++}`}>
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
        tokens.push(
          <strong key={`${baseKey}-b-${key++}`}>
            {remaining.slice(2, endIdx)}
          </strong>
        );
        remaining = remaining.slice(endIdx + 2);
        matched = true;
      }
    }

    // Strikethrough ~~text~~
    if (!matched && remaining.startsWith("~~")) {
      const endIdx = remaining.indexOf("~~", 2);
      if (endIdx !== -1) {
        tokens.push(
          <del key={`${baseKey}-del-${key++}`}>
            {remaining.slice(2, endIdx)}
          </del>
        );
        remaining = remaining.slice(endIdx + 2);
        matched = true;
      }
    }

    // Italic *text* or _text_
    if (!matched && (remaining.startsWith("*") || remaining.startsWith("_"))) {
      const delimiter = remaining[0];
      // Prevent matching bold (** or __)
      if (
        !(delimiter === "*" && remaining.startsWith("**")) &&
        !(delimiter === "_" && remaining.startsWith("__"))
      ) {
        const endIdx = remaining.indexOf(delimiter, 1);
        if (endIdx !== -1) {
          tokens.push(
            <em key={`${baseKey}-i-${key++}`}>{remaining.slice(1, endIdx)}</em>
          );
          remaining = remaining.slice(endIdx + 1);
          matched = true;
        }
      }
    }

    // Inline code `text`
    if (!matched && remaining.startsWith("`")) {
      const endIdx = remaining.indexOf("`", 1);
      if (endIdx !== -1) {
        tokens.push(
          <code key={`${baseKey}-code-${key++}`}>
            {remaining.slice(1, endIdx)}
          </code>
        );
        remaining = remaining.slice(endIdx + 1);
        matched = true;
      }
    }

    // Subscript <sub>text</sub>
    if (!matched && remaining.startsWith("<sub>")) {
      const endIdx = remaining.indexOf("</sub>");
      if (endIdx !== -1) {
        tokens.push(
          <sub key={`${baseKey}-sub-${key++}`}>
            {remaining.slice(5, endIdx)}
          </sub>
        );
        remaining = remaining.slice(endIdx + 6);
        matched = true;
      }
    }

    // Superscript <sup>text</sup>
    if (!matched && remaining.startsWith("<sup>")) {
      const endIdx = remaining.indexOf("</sup>");
      if (endIdx !== -1) {
        tokens.push(
          <sup key={`${baseKey}-sup-${key++}`}>
            {remaining.slice(5, endIdx)}
          </sup>
        );
        remaining = remaining.slice(endIdx + 6);
        matched = true;
      }
    }

    // Underline <ins>text</ins>
    if (!matched && remaining.startsWith("<ins>")) {
      const endIdx = remaining.indexOf("</ins>");
      if (endIdx !== -1) {
        tokens.push(
          <ins key={`${baseKey}-ins-${key++}`}>
            {remaining.slice(5, endIdx)}
          </ins>
        );
        remaining = remaining.slice(endIdx + 6);
        matched = true;
      }
    }

    // No match, add the character and continue
    if (!matched) {
      tokens.push(
        <React.Fragment key={`${baseKey}-frag-${key++}`}>
          {remaining[0]}
        </React.Fragment>
      );
      remaining = remaining.slice(1);
    }
  }

  return <>{tokens}</>;
}
