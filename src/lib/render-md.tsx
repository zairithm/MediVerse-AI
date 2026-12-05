import type { ReactNode } from "react";

/** Inline: **bold** and *italic*. */
function inline(text: string, key: string | number): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).map((part, i) => {
    const k = `${key}-${i}`;
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={k} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) return <em key={k}>{part.slice(1, -1)}</em>;
    return <span key={k}>{part}</span>;
  });
}

const BULLET = /^\s*([-*•]|\d+[.)])\s+/;
const HEADING = /^#{1,4}\s+/;

/**
 * Minimal, safe markdown for AI answers: paragraphs, headings, bullet and numbered
 * lists (also when they follow a heading line without a blank line), **bold**, *italic*.
 */
export function renderMarkdown(text: string): ReactNode {
  const out: ReactNode[] = [];
  let para: string[] = [];
  let list: string[] = [];

  const flushPara = () => {
    if (!para.length) return;
    const lines = para;
    out.push(
      <p key={out.length}>
        {lines.map((l, i) => (
          <span key={i}>
            {i > 0 ? <br /> : null}
            {inline(l, i)}
          </span>
        ))}
      </p>,
    );
    para = [];
  };
  const flushList = () => {
    if (!list.length) return;
    const items = list;
    out.push(
      <ul key={out.length}>
        {items.map((l, i) => (
          <li key={i}>{inline(l, i)}</li>
        ))}
      </ul>,
    );
    list = [];
  };

  for (const raw of text.trim().split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushPara();
      flushList();
    } else if (BULLET.test(line)) {
      flushPara();
      list.push(line.replace(BULLET, ""));
    } else if (HEADING.test(line)) {
      flushPara();
      flushList();
      out.push(
        <p key={out.length} className="font-semibold">
          {inline(line.replace(HEADING, ""), 0)}
        </p>,
      );
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();

  return <div className="prose-body">{out}</div>;
}
