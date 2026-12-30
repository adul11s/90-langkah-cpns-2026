import type { ReactNode } from "react";

/**
 * Renderer markdown minimal untuk lesson.md (tanpa dependency).
 * Mendukung: heading #..###, list -/1., paragraf, **tebal**.
 * Teks dirender sebagai text node React — tidak ada HTML mentah.
 */

export type MarkdownBlock =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "quote"; lines: string[] }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "code"; language: string; text: string };

function tableCells(line: string): string[] | null {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return null;
  const withoutEdges = trimmed.replace(/^\|/, "").replace(/\|$/, "");
  const cells = withoutEdges.split("|").map((cell) => cell.trim());
  return cells.length > 1 ? cells : null;
}

function isTableSeparator(line: string): boolean {
  const cells = tableCells(line);
  return cells !== null && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

export function renderMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  const lines = markdown.split("\n");
  let paragraph: string[] = [];
  let listItems: string[] | null = null;
  let ordered = false;

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: "paragraph", text: paragraph.join(" ") });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (listItems !== null) {
      blocks.push({ type: "list", ordered, items: listItems });
      listItems = null;
    }
  };

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const rawLine = lines[lineIndex];
    const line = rawLine.trimEnd();
    const fence = /^\s*```\s*([^\s`]*)\s*$/.exec(line);
    if (fence) {
      flushParagraph();
      flushList();
      const codeLines: string[] = [];
      lineIndex += 1;
      while (lineIndex < lines.length && !/^\s*```\s*$/.test(lines[lineIndex])) {
        codeLines.push(lines[lineIndex].replace(/\r$/, ""));
        lineIndex += 1;
      }
      blocks.push({ type: "code", language: fence[1] || "text", text: codeLines.join("\n") });
      continue;
    }

    const headerCells = tableCells(line);
    if (headerCells !== null && lineIndex + 1 < lines.length && isTableSeparator(lines[lineIndex + 1])) {
      flushParagraph();
      flushList();
      const rows: string[][] = [];
      lineIndex += 2;
      while (lineIndex < lines.length) {
        const row = tableCells(lines[lineIndex]);
        if (row === null) {
          lineIndex -= 1;
          break;
        }
        rows.push(row);
        lineIndex += 1;
      }
      blocks.push({ type: "table", headers: headerCells, rows });
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2].trim() });
      continue;
    }
    if (/^>\s?/.test(line)) {
      flushParagraph();
      flushList();
      const quote: string[] = [];
      while (lineIndex < lines.length && /^>\s?/.test(lines[lineIndex])) {
        quote.push(lines[lineIndex].replace(/^>\s?/, "").trim());
        lineIndex += 1;
      }
      lineIndex -= 1;
      blocks.push({ type: "quote", lines: quote.filter((item) => item !== "") });
      continue;
    }
    const unordered = /^[-*]\s+(.*)$/.exec(line.trim());
    if (unordered) {
      flushParagraph();
      if (listItems !== null && ordered) flushList();
      if (listItems === null) {
        listItems = [];
        ordered = false;
      }
      listItems.push(unordered[1].trim());
      continue;
    }
    const numberedList = /^\d+[.)]\s+(.*)$/.exec(line.trim());
    if (numberedList) {
      flushParagraph();
      if (listItems !== null && !ordered) flushList();
      if (listItems === null) {
        listItems = [];
        ordered = true;
      }
      listItems.push(numberedList[1].trim());
      continue;
    }
    if (line.trim() === "") {
      flushParagraph();
      flushList();
      continue;
    }
    flushList();
    paragraph.push(line.trim());
  }
  flushParagraph();
  flushList();
  return blocks;
}

/** Render inline bold, code status, code biasa, dan tautan sebagai React nodes. */
function inline(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s](?:[^*]*[^*\s])?)\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIndex = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    if (match[1] !== undefined) {
      nodes.push(<strong key={`${keyBase}-${tokenIndex}`}>{match[1]}</strong>);
    } else if (match[2] !== undefined) {
      const value = match[2].trim();
      const isStatus = ["VERIFIED", "UNVERIFIED", "DRAFT", "PLANNED"].includes(value.toUpperCase());
      nodes.push(isStatus ? <strong key={`${keyBase}-${tokenIndex}`}>{value}</strong> : <code key={`${keyBase}-${tokenIndex}`}>{value}</code>);
    } else if (match[3] !== undefined && match[4] !== undefined) {
      const href = match[4];
      const safeHref = /^(https?:\/\/|\/|#)/.test(href) ? href : null;
      nodes.push(safeHref === null ? match[3] : <a key={`${keyBase}-${tokenIndex}`} href={safeHref}>{match[3]}</a>);
    }
    else if (match[5] !== undefined) nodes.push(<em key={`${keyBase}-${tokenIndex}`}>{match[5]}</em>);
    lastIndex = pattern.lastIndex;
    tokenIndex += 1;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

export function MarkdownView({ markdown }: { markdown: string }) {
  const blocks = renderMarkdownBlocks(markdown);
  return (
    <div className="lesson-body">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          const Tag = (`h${Math.min(4, block.level)}` as "h1" | "h2" | "h3" | "h4");
          return <Tag key={index}>{block.text}</Tag>;
        }
        if (block.type === "list") {
          const Tag = block.ordered ? "ol" : "ul";
          return (
            <Tag key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{inline(item, `${index}-${itemIndex}`)}</li>
              ))}
            </Tag>
          );
        }
        if (block.type === "table") {
          return (
            <div className="lesson-table-wrap" key={index}>
              <table>
                <thead>
                  <tr>{block.headers.map((header, headerIndex) => <th key={headerIndex}>{inline(header, `${index}-h-${headerIndex}`)}</th>)}</tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, cellIndex) => <td key={cellIndex}>{inline(cell, `${index}-${rowIndex}-${cellIndex}`)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.type === "quote") {
          return <blockquote key={index}>{block.lines.map((item, lineIndex) => <p key={lineIndex}>{inline(item, `${index}-q-${lineIndex}`)}</p>)}</blockquote>;
        }
        if (block.type === "code") {
          return <pre className="lesson-code" data-language={block.language} key={index}><code>{block.text}</code></pre>;
        }
        return <p key={index}>{inline(block.text, String(index))}</p>;
      })}
    </div>
  );
}
