// OMITTED THIS FILE , USING A LIB NOW

// import React from "react";

// // This function parses GitHub-flavored Markdown (.md) format into JSX
// // Reference: https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax

// // Supported Syntax:
// // 1. Headings:
// //    # Heading 1
// //    ## Heading 2
// //    ### Heading 3
// // 2. Text Styling:
// //    **Bold text** or __Bold text__
// //    *Italic text* or _Italic text_
// //    ***Bold and italic*** or ___Bold and italic___
// //    ~~Strikethrough~~
// //    <sub>Subscript</sub>
// //    <sup>Superscript</sup>
// //    <ins>Underline</ins>
// // 3. Lists:
// //    Unordered: - Item
// //    Ordered: 1. Item
// // 4. Links and Images:
// //    [Link text](https://example.com)
// //    ![Image alt text](https://example.com/image.jpg)
// // 5. Code:
// //    Inline: `code`
// //    Block: ```\ncode block\n```
// // 6. Blockquotes:
// //    > Quoted text

// type Block =
//   | { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; text: string }
//   | { type: "hr" }
//   | { type: "code"; lang: string | null; code: string }
//   | { type: "blockquote"; blocks: Block[] }
//   | { type: "list"; ordered: boolean; items: ListItem[] }
//   | { type: "table"; header: string[]; align: Align[]; rows: string[][] }
//   | { type: "p"; text: string };

// type ListItem = { blocks: Block[] };
// type Align = "left" | "center" | "right" | "none";

// export function parseMarkdownToJSX(markdown: string): React.ReactNode {
//   try {
//     if (!markdown || typeof markdown !== "string") {
//       return <>{markdown || ""}</>;
//     }

//     const normalized = normalizeNewlines(markdown);
//     const lines = normalized.split("\n");

//     const blocks = parseBlocks(lines);

//     return <>{renderBlocks(blocks, "root")}</>;
//   } catch (error) {
//     // If parsing fails (e.g., during streaming with incomplete markdown), return plain text
//     console.warn("Markdown parsing failed, falling back to plain text:", error);
//     return <>{markdown}</>;
//   }
// }

// /* ----------------------------- Block parsing ----------------------------- */

// function parseBlocks(
//   lines: string[],
//   startIdx = 0,
//   stopOn?: (line: string) => boolean
// ): Block[] {
//   const out: Block[] = [];
//   let i = startIdx;

//   const isStop = (line: string) => (stopOn ? stopOn(line) : false);

//   while (i < lines.length) {
//     const line = lines[i];

//     if (isStop(line)) break;

//     // Skip leading blank lines between blocks (but don’t emit <br>)
//     if (isBlank(line)) {
//       i++;
//       continue;
//     }

//     // Fenced code block ``` or ```lang
//     const fence = line.match(/^```(\w+)?\s*$/);
//     if (fence) {
//       const lang = fence[1] ?? null;
//       i++;
//       const codeLines: string[] = [];
//       while (i < lines.length && !lines[i].match(/^```\s*$/)) {
//         codeLines.push(lines[i]);
//         i++;
//       }
//       // consume closing fence if present
//       if (i < lines.length && lines[i].match(/^```\s*$/)) i++;
//       out.push({ type: "code", lang, code: codeLines.join("\n") });
//       continue;
//     }

//     // Horizontal rule
//     if (isHr(line)) {
//       out.push({ type: "hr" });
//       i++;
//       continue;
//     }

//     // Heading #..######
//     const h = line.match(/^(#{1,6})\s+(.*)$/);
//     if (h) {
//       const level = h[1].length as 1 | 2 | 3 | 4 | 5 | 6;
//       out.push({ type: "heading", level, text: h[2].trimEnd() });
//       i++;
//       continue;
//     }

//     // Blockquote (can span multiple lines)
//     if (line.trimStart().startsWith(">")) {
//       const quoteLines: string[] = [];
//       while (i < lines.length && lines[i].trimStart().startsWith(">")) {
//         // Remove one leading >
//         quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
//         i++;
//       }
//       // Recursively parse inside the blockquote
//       const inner = parseBlocks(quoteLines);
//       out.push({ type: "blockquote", blocks: inner });
//       continue;
//     }

//     // Table (GFM): header row + divider row with --- and optional colons
//     if (looksLikeTableStart(lines, i)) {
//       const { block, nextIndex } = parseTable(lines, i);
//       out.push(block);
//       i = nextIndex;
//       continue;
//     }

//     // Lists (ordered/unordered), including nested by indentation
//     if (looksLikeListItem(line)) {
//       const { block, nextIndex } = parseList(lines, i);
//       out.push(block);
//       i = nextIndex;
//       continue;
//     }

//     // Paragraph: consume consecutive lines until blank or new block starts
//     const paraLines: string[] = [];
//     while (
//       i < lines.length &&
//       !isBlank(lines[i]) &&
//       !lines[i].match(/^```/) &&
//       !isHr(lines[i]) &&
//       !lines[i].match(/^(#{1,6})\s+/) &&
//       !lines[i].trimStart().startsWith(">") &&
//       !looksLikeTableStart(lines, i) &&
//       !looksLikeListItem(lines[i])
//     ) {
//       paraLines.push(lines[i]);
//       i++;
//     }

//     // Join paragraph lines with spaces (GFM-like soft wrap)
//     const text = collapseSoftWrap(paraLines);
//     out.push({ type: "p", text });
//   }

//   return out;
// }

// /* ------------------------------ List parsing ----------------------------- */

// function parseList(
//   lines: string[],
//   start: number
// ): { block: Block; nextIndex: number } {
//   // Determine list type from first line
//   const first = lines[start];
//   const firstInfo = getListMarkerInfo(first);
//   if (!firstInfo) {
//     return { block: { type: "p", text: first }, nextIndex: start + 1 };
//   }

//   const { ordered, indent } = firstInfo;
//   const items: ListItem[] = [];
//   let i = start;

//   while (i < lines.length) {
//     const info = getListMarkerInfo(lines[i]);
//     if (!info) break;

//     // same list continues only if same ordered-ness and indent <= current indent? (GFM: exact indent match)
//     if (info.ordered !== ordered || info.indent !== indent) break;

//     // Consume this item’s first line (after marker)
//     const firstLineText = info.text;

//     // Now consume any subsequent “continuation” lines that belong to this item:
//     // - blank lines allowed (loose lists)
//     // - indented lines (>= indent + 2) are considered part of the item
//     i++;
//     const itemLines: string[] = [firstLineText];

//     while (i < lines.length) {
//       const line = lines[i];

//       if (isBlank(line)) {
//         // Keep blank line to allow nested blocks inside item
//         itemLines.push("");
//         i++;
//         continue;
//       }

//       const nextInfo = getListMarkerInfo(line);

//       // New sibling item?
//       if (
//         nextInfo &&
//         nextInfo.indent === indent &&
//         nextInfo.ordered === ordered
//       )
//         break;

//       // If line is indented more than current list indent, it belongs to this item
//       const leading = countLeadingSpaces(line);
//       if (leading > indent) {
//         itemLines.push(line.slice(indent + 2)); // normalize indentation inside item
//         i++;
//         continue;
//       }

//       // Otherwise item ends
//       break;
//     }

//     // Parse item lines as blocks (this enables nested lists/tables/etc.)
//     const itemBlocks = parseBlocks(itemLines);
//     items.push({ blocks: itemBlocks });
//   }

//   return { block: { type: "list", ordered, items }, nextIndex: i };
// }

// function looksLikeListItem(line: string): boolean {
//   return !!getListMarkerInfo(line);
// }

// function getListMarkerInfo(line: string): null | {
//   ordered: boolean;
//   indent: number;
//   text: string;
// } {
//   // Allow indentation
//   const indent = countLeadingSpaces(line);
//   const trimmed = line.slice(indent);

//   // Unordered: -, *, +
//   const ul = trimmed.match(/^([-*+])\s+(.*)$/);
//   if (ul) {
//     return { ordered: false, indent, text: ul[2] };
//   }

//   // Ordered: 1. text
//   const ol = trimmed.match(/^(\d+)\.\s+(.*)$/);
//   if (ol) {
//     return { ordered: true, indent, text: ol[2] };
//   }

//   return null;
// }

// /* ------------------------------ Table parsing ---------------------------- */

// function looksLikeTableStart(lines: string[], i: number): boolean {
//   if (i + 1 >= lines.length) return false;
//   const header = lines[i];
//   const divider = lines[i + 1];
//   if (!header.includes("|")) return false;
//   if (!divider.includes("|")) return false;

//   // divider like: | --- | :---: | ---: |
//   const cells = splitTableRow(divider);
//   if (cells.length < 2) return false;

//   return cells.every((c) => /^:?-{3,}:?$/.test(c.trim()));
// }

// function parseTable(
//   lines: string[],
//   start: number
// ): { block: Block; nextIndex: number } {
//   const headerCells = splitTableRow(lines[start]).map((c) => c.trim());
//   const dividerCells = splitTableRow(lines[start + 1]).map((c) => c.trim());

//   const align: Align[] = dividerCells.map((d) => {
//     const left = d.startsWith(":");
//     const right = d.endsWith(":");
//     if (left && right) return "center";
//     if (left) return "left";
//     if (right) return "right";
//     return "none";
//   });

//   const rows: string[][] = [];
//   let i = start + 2;
//   while (i < lines.length && lines[i].includes("|") && !isBlank(lines[i])) {
//     const row = splitTableRow(lines[i]).map((c) => c.trim());
//     // pad/trim to header length
//     while (row.length < headerCells.length) row.push("");
//     rows.push(row.slice(0, headerCells.length));
//     i++;
//   }

//   return {
//     block: { type: "table", header: headerCells, align, rows },
//     nextIndex: i,
//   };
// }

// function splitTableRow(line: string): string[] {
//   // Trim optional leading/trailing pipes
//   const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
//   // Basic split (no escaped pipes support)
//   return trimmed.split("|");
// }

// /* ------------------------------ Rendering -------------------------------- */

// function renderBlocks(blocks: Block[], baseKey: string): React.ReactNode[] {
//   return blocks.map((b, idx) => {
//     const key = `${baseKey}-${idx}`;

//     switch (b.type) {
//       case "heading": {
//         const tag = `h${b.level}` as const;
//         return React.createElement(tag, { key }, parseInline(b.text, key));
//       }

//       case "hr":
//         return <hr key={key} />;

//       case "code":
//         return (
//           <pre key={key}>
//             <code data-lang={b.lang ?? undefined}>{b.code}</code>
//           </pre>
//         );

//       case "blockquote":
//         return <blockquote key={key}>{renderBlocks(b.blocks, key)}</blockquote>;

//       case "list":
//         return b.ordered ? (
//           <ol key={key}>
//             {b.items.map((it, j) => (
//               <li key={`${key}-li-${j}`}>
//                 {renderBlocks(it.blocks, `${key}-li-${j}`)}
//               </li>
//             ))}
//           </ol>
//         ) : (
//           <ul key={key}>
//             {b.items.map((it, j) => (
//               <li key={`${key}-li-${j}`}>
//                 {renderBlocks(it.blocks, `${key}-li-${j}`)}
//               </li>
//             ))}
//           </ul>
//         );

//       case "table":
//         return (
//           <table key={key}>
//             <thead>
//               <tr>
//                 {b.header.map((h, j) => (
//                   <th key={`${key}-th-${j}`} style={alignStyle(b.align[j])}>
//                     {parseInline(h, `${key}-th-${j}`)}
//                   </th>
//                 ))}
//               </tr>
//             </thead>
//             <tbody>
//               {b.rows.map((row, r) => (
//                 <tr key={`${key}-tr-${r}`}>
//                   {row.map((cell, c) => (
//                     <td
//                       key={`${key}-td-${r}-${c}`}
//                       style={alignStyle(b.align[c])}
//                     >
//                       {parseInline(cell, `${key}-td-${r}-${c}`)}
//                     </td>
//                   ))}
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         );

//       case "p":
//         return <p key={key}>{parseInline(b.text, key)}</p>;
//     }
//   });
// }

// function alignStyle(a: Align): React.CSSProperties | undefined {
//   if (a === "none") return undefined;
//   return { textAlign: a };
// }

// /* ---------------------------- Inline parsing ----------------------------- */
// /**
//  * Inline parsing: still “no dependency”, but much more robust than char-by-char.
//  * Strategy:
//  * - Walk through string and match the earliest token among known patterns.
//  * - Supports nested emphasis in a limited but practical way by recursively parsing inside emphasis content.
//  */
// function parseInline(text: string, baseKey: string): React.ReactNode {
//   const nodes: React.ReactNode[] = [];
//   let i = 0;
//   let k = 0;

//   while (i < text.length) {
//     const rest = text.slice(i);

//     // Image ![alt](url)
//     const img = rest.match(/^!\[([^\]]*)\]\(([^)]+)\)/);
//     if (img) {
//       nodes.push(
//         <img key={`${baseKey}-img-${k++}`} src={img[2]} alt={img[1]} />
//       );
//       i += img[0].length;
//       continue;
//     }

//     // Link [text](url)
//     const link = rest.match(/^\[([^\]]+)\]\(([^)]+)\)/);
//     if (link) {
//       const href = link[2];
//       nodes.push(
//         <a
//           key={`${baseKey}-a-${k++}`}
//           href={href}
//           target="_blank"
//           rel="noreferrer noopener"
//         >
//           {parseInline(link[1], `${baseKey}-a-${k}`)}
//         </a>
//       );
//       i += link[0].length;
//       continue;
//     }

//     // Inline code `code`
//     const code = rest.match(/^`([^`]+)`/);
//     if (code) {
//       nodes.push(<code key={`${baseKey}-code-${k++}`}>{code[1]}</code>);
//       i += code[0].length;
//       continue;
//     }

//     // <sub>, <sup>, <ins>
//     const sub = rest.match(/^<sub>([\s\S]*?)<\/sub>/);
//     if (sub) {
//       nodes.push(
//         <sub key={`${baseKey}-sub-${k++}`}>
//           {parseInline(sub[1], `${baseKey}-subi-${k}`)}
//         </sub>
//       );
//       i += sub[0].length;
//       continue;
//     }
//     const sup = rest.match(/^<sup>([\s\S]*?)<\/sup>/);
//     if (sup) {
//       nodes.push(
//         <sup key={`${baseKey}-sup-${k++}`}>
//           {parseInline(sup[1], `${baseKey}-supi-${k}`)}
//         </sup>
//       );
//       i += sup[0].length;
//       continue;
//     }
//     const ins = rest.match(/^<ins>([\s\S]*?)<\/ins>/);
//     if (ins) {
//       nodes.push(
//         <ins key={`${baseKey}-ins-${k++}`}>
//           {parseInline(ins[1], `${baseKey}-insi-${k}`)}
//         </ins>
//       );
//       i += ins[0].length;
//       continue;
//     }

//     // ***bold+italic***
//     const bi = rest.match(/^\*\*\*([\s\S]+?)\*\*\*/);
//     if (bi) {
//       nodes.push(
//         <strong key={`${baseKey}-bi-${k++}`}>
//           <em>{parseInline(bi[1], `${baseKey}-bii-${k}`)}</em>
//         </strong>
//       );
//       i += bi[0].length;
//       continue;
//     }
//     const bi2 = rest.match(/^___([\s\S]+?)___/);
//     if (bi2) {
//       nodes.push(
//         <strong key={`${baseKey}-bi2-${k++}`}>
//           <em>{parseInline(bi2[1], `${baseKey}-bi2i-${k}`)}</em>
//         </strong>
//       );
//       i += bi2[0].length;
//       continue;
//     }

//     // **bold** or __bold__
//     const bold = rest.match(/^\*\*([\s\S]+?)\*\*/);
//     if (bold) {
//       nodes.push(
//         <strong key={`${baseKey}-b-${k++}`}>
//           {parseInline(bold[1], `${baseKey}-bi-${k}`)}
//         </strong>
//       );
//       i += bold[0].length;
//       continue;
//     }
//     const bold2 = rest.match(/^__([\s\S]+?)__/);
//     if (bold2) {
//       nodes.push(
//         <strong key={`${baseKey}-b2-${k++}`}>
//           {parseInline(bold2[1], `${baseKey}-b2i-${k}`)}
//         </strong>
//       );
//       i += bold2[0].length;
//       continue;
//     }

//     // ~~strike~~
//     const del = rest.match(/^~~([\s\S]+?)~~/);
//     if (del) {
//       nodes.push(
//         <del key={`${baseKey}-del-${k++}`}>
//           {parseInline(del[1], `${baseKey}-deli-${k}`)}
//         </del>
//       );
//       i += del[0].length;
//       continue;
//     }

//     // *italic* or _italic_ (avoid matching ** / __)
//     const italic = rest.match(/^\*([^*\n]+?)\*/);
//     if (italic && !rest.startsWith("**")) {
//       nodes.push(
//         <em key={`${baseKey}-i-${k++}`}>
//           {parseInline(italic[1], `${baseKey}-ii-${k}`)}
//         </em>
//       );
//       i += italic[0].length;
//       continue;
//     }
//     const italic2 = rest.match(/^_([^_\n]+?)_/);
//     if (italic2 && !rest.startsWith("__")) {
//       nodes.push(
//         <em key={`${baseKey}-i2-${k++}`}>
//           {parseInline(italic2[1], `${baseKey}-i2i-${k}`)}
//         </em>
//       );
//       i += italic2[0].length;
//       continue;
//     }

//     // Default: emit one char
//     nodes.push(
//       <React.Fragment key={`${baseKey}-t-${k++}`}>{text[i]}</React.Fragment>
//     );
//     i++;
//   }

//   return <>{nodes}</>;
// }

// /* ------------------------------- Helpers --------------------------------- */

// function normalizeNewlines(s: string): string {
//   return s.replace(/\r\n?/g, "\n");
// }

// function isBlank(line: string): boolean {
//   return line.trim().length === 0;
// }

// function isHr(line: string): boolean {
//   const t = line.trim();
//   return t === "---" || t === "***" || t === "___" || /^(-\s*){3,}$/.test(t);
// }

// function countLeadingSpaces(s: string): number {
//   let n = 0;
//   while (n < s.length && s[n] === " ") n++;
//   return n;
// }

// function collapseSoftWrap(lines: string[]): string {
//   // Join consecutive non-empty lines with a single space.
//   // Keep explicit “hard breaks” if user ends a line with two spaces.
//   const out: string[] = [];
//   for (let i = 0; i < lines.length; i++) {
//     const line = lines[i];

//     if (i === 0) {
//       out.push(line.trimEnd());
//       continue;
//     }

//     const prev = lines[i - 1];

//     const prevHardBreak = prev.endsWith("  ");
//     if (prevHardBreak) {
//       out.push("\n" + line.trimEnd());
//     } else {
//       out.push(" " + line.trim());
//     }
//   }
//   return out.join("").replace(/\s+\n/g, "\n"); // clean space before hard breaks
// }
