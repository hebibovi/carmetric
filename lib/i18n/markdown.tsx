import { Fragment, type ReactNode } from "react";
import { LocaleLink } from "./client";

/**
 * Tiny renderer for developer-authored copy (never user input). Supports paragraphs,
 * "## " headings, "- " and "1. " lists, **bold**, `code`, ^superscript^ and [text](url).
 */
const INLINE = /\*\*(.+?)\*\*|`(.+?)`|\^(.+?)\^|\[(.+?)\]\((.+?)\)/g;
const linkClass = "text-accent-text underline underline-offset-4";

export function inline(text: string): ReactNode {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = m.index;
    if (m[1]) out.push(<strong key={key}>{m[1]}</strong>);
    else if (m[2]) out.push(<code key={key}>{m[2]}</code>);
    else if (m[3]) out.push(<sup key={key}>{m[3]}</sup>);
    else if (m[5].startsWith("/"))
      out.push(
        <LocaleLink key={key} href={m[5]} className={linkClass}>
          {m[4]}
        </LocaleLink>,
      );
    else
      out.push(
        <a
          key={key}
          href={m[5]}
          className={linkClass}
          {...(m[5].startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
        >
          {m[4]}
        </a>,
      );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type Block = { tag: "p" | "h2" | "ul" | "ol"; lines: string[] };

function parse(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.trim().split("\n")) {
    const line = raw.trim();
    if (!line) {
      blocks.push({ tag: "p", lines: [] });
      continue;
    }
    const item = /^(-|\d+\.) (.*)$/.exec(line);
    const tag = item ? (item[1] === "-" ? "ul" : "ol") : line.startsWith("## ") ? "h2" : "p";
    const content = item ? item[2] : tag === "h2" ? line.slice(3) : line;
    const previous = blocks.at(-1);
    if (previous?.tag === tag && previous.lines.length > 0 && tag !== "h2") {
      if (tag === "p") previous.lines[0] += ` ${content}`;
      else previous.lines.push(content);
    } else blocks.push({ tag, lines: [content] });
  }
  return blocks.filter((b) => b.lines.length > 0);
}

/** `slots` replaces a paragraph that is exactly "{{name}}" with a component. */
export function md(text: string, slots: Record<string, ReactNode> = {}): ReactNode {
  return parse(text).map(({ tag, lines }, i) => {
    const slot = /^\{\{(\w+)\}\}$/.exec(lines[0]);
    if (slot) return <Fragment key={i}>{slots[slot[1]]}</Fragment>;
    if (tag === "ul" || tag === "ol") {
      const List = tag;
      return (
        <List key={i}>
          {lines.map((line, j) => (
            <li key={j}>{inline(line)}</li>
          ))}
        </List>
      );
    }
    const Tag = tag;
    return <Tag key={i}>{inline(lines[0])}</Tag>;
  });
}
