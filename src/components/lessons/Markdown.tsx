import type { ReactNode } from "react";

/**
 * Renderer markdown minimal untuk lesson.md (tanpa dependency).
 * Mendukung: heading #..###, list -/1., paragraf, **tebal**.
 * Teks dirender sebagai text node React — tidak ada HTML mentah.
 */

export type MarkdownBlock =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] };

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

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2].trim() });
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

/** Render inline **bold** sebagai React nodes (text aman). */
function inline(text: string, keyBase: string): ReactNode[] {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((part, index) =>
    index % 2 === 1 ? <strong key={`${keyBase}-${index}`}>{part}</strong> : part,
  );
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
        return <p key={index}>{inline(block.text, String(index))}</p>;
      })}
    </div>
  );
}
