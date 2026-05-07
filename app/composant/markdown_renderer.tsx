"use client";

import type { ReactNode } from "react";

type MarkdownRendererProps = {
    markdown: string;
    className?: string;
};

type MarkdownBlock =
    | {
          type: "heading";
          level: 1 | 2 | 3 | 4;
          content: string;
          key: string;
      }
    | {
          type: "paragraph";
          content: string;
          key: string;
      }
    | {
          type: "blockquote";
          content: string;
          key: string;
      }
    | {
          type: "ul" | "ol";
          items: string[];
          key: string;
      };

type InlineToken =
    | {
          type: "text";
          value: string;
          index: number;
          length: number;
      }
    | {
          type: "link";
          label: string;
          href: string;
          index: number;
          length: number;
      }
    | {
          type: "strong" | "em" | "code";
          value: string;
          index: number;
          length: number;
      };

function parseMarkdown(markdown: string): MarkdownBlock[] {
    const lines = markdown.replace(/\r\n/g, "\n").split("\n");
    const blocks: MarkdownBlock[] = [];
    let paragraphLines: string[] = [];
    let quoteLines: string[] = [];
    let listBlock: { type: "ul" | "ol"; items: string[] } | null = null;

    const nextKey = () => `markdown-block-${blocks.length}`;

    const flushParagraph = () => {
        if (paragraphLines.length === 0) return;

        blocks.push({
            type: "paragraph",
            content: paragraphLines.join(" "),
            key: nextKey(),
        });
        paragraphLines = [];
    };

    const flushQuote = () => {
        if (quoteLines.length === 0) return;

        blocks.push({
            type: "blockquote",
            content: quoteLines.join(" "),
            key: nextKey(),
        });
        quoteLines = [];
    };

    const flushList = () => {
        if (!listBlock) return;

        blocks.push({
            type: listBlock.type,
            items: listBlock.items,
            key: nextKey(),
        });
        listBlock = null;
    };

    for (const rawLine of lines) {
        const line = rawLine.trim();

        if (!line) {
            flushParagraph();
            flushQuote();
            flushList();
            continue;
        }

        const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
        if (headingMatch) {
            flushParagraph();
            flushQuote();
            flushList();

            blocks.push({
                type: "heading",
                level: headingMatch[1].length as 1 | 2 | 3 | 4,
                content: headingMatch[2].trim(),
                key: nextKey(),
            });
            continue;
        }

        const quoteMatch = line.match(/^>\s?(.+)$/);
        if (quoteMatch) {
            flushParagraph();
            flushList();
            quoteLines.push(quoteMatch[1].trim());
            continue;
        }

        const unorderedListMatch = line.match(/^[-*+]\s+(.+)$/);
        const orderedListMatch = line.match(/^\d+[.)]\s+(.+)$/);
        if (unorderedListMatch || orderedListMatch) {
            flushParagraph();
            flushQuote();

            const listType = orderedListMatch ? "ol" : "ul";
            const item = (orderedListMatch?.[1] ?? unorderedListMatch?.[1] ?? "").trim();

            if (!listBlock || listBlock.type !== listType) {
                flushList();
                listBlock = { type: listType, items: [] };
            }

            listBlock.items.push(item);
            continue;
        }

        flushQuote();
        flushList();
        paragraphLines.push(line);
    }

    flushParagraph();
    flushQuote();
    flushList();

    return blocks;
}

function isSafeHref(href: string) {
    return href.startsWith("/") || href.startsWith("#") || /^https?:\/\//i.test(href);
}

function findNextInlineToken(text: string): InlineToken | null {
    const candidates: InlineToken[] = [];
    const linkMatch = text.match(/\[([^\]]+)\]\(([^)\s]+)\)/);
    const codeMatch = text.match(/`([^`]+)`/);
    const strongMatch = text.match(/\*\*([^*]+)\*\*/);
    const emphasisMatch = text.match(/(?<!\*)\*([^*]+)\*(?!\*)/);

    if (linkMatch?.index !== undefined) {
        candidates.push({
            type: "link",
            label: linkMatch[1],
            href: linkMatch[2],
            index: linkMatch.index,
            length: linkMatch[0].length,
        });
    }

    if (codeMatch?.index !== undefined) {
        candidates.push({
            type: "code",
            value: codeMatch[1],
            index: codeMatch.index,
            length: codeMatch[0].length,
        });
    }

    if (strongMatch?.index !== undefined) {
        candidates.push({
            type: "strong",
            value: strongMatch[1],
            index: strongMatch.index,
            length: strongMatch[0].length,
        });
    }

    if (emphasisMatch?.index !== undefined) {
        candidates.push({
            type: "em",
            value: emphasisMatch[1],
            index: emphasisMatch.index,
            length: emphasisMatch[0].length,
        });
    }

    return candidates.sort((first, second) => first.index - second.index)[0] ?? null;
}

function renderInline(text: string): ReactNode[] {
    const nodes: ReactNode[] = [];
    let remaining = text;
    let key = 0;

    while (remaining.length > 0) {
        const nextToken = findNextInlineToken(remaining);

        if (!nextToken) {
            nodes.push(remaining);
            break;
        }

        if (nextToken.index > 0) {
            nodes.push(remaining.slice(0, nextToken.index));
        }

        const nodeKey = `inline-${key}`;

        if (nextToken.type === "link") {
            nodes.push(
                isSafeHref(nextToken.href) ? (
                    <a key={nodeKey} href={nextToken.href} target="_blank" rel="noreferrer">
                        {nextToken.label}
                    </a>
                ) : (
                    nextToken.label
                )
            );
        }

        if (nextToken.type === "code") {
            nodes.push(<code key={nodeKey}>{nextToken.value}</code>);
        }

        if (nextToken.type === "strong") {
            nodes.push(<strong key={nodeKey}>{nextToken.value}</strong>);
        }

        if (nextToken.type === "em") {
            nodes.push(<em key={nodeKey}>{nextToken.value}</em>);
        }

        remaining = remaining.slice(nextToken.index + nextToken.length);
        key += 1;
    }

    return nodes;
}

function renderBlock(block: MarkdownBlock) {
    if (block.type === "heading") {
        const HeadingTag = `h${block.level}` as "h1" | "h2" | "h3" | "h4";
        return <HeadingTag key={block.key}>{renderInline(block.content)}</HeadingTag>;
    }

    if (block.type === "paragraph") {
        return <p key={block.key}>{renderInline(block.content)}</p>;
    }

    if (block.type === "blockquote") {
        return <blockquote key={block.key}>{renderInline(block.content)}</blockquote>;
    }

    const ListTag = block.type;
    return (
        <ListTag key={block.key}>
            {block.items.map((item, index) => (
                <li key={`${block.key}-${index}`}>{renderInline(item)}</li>
            ))}
        </ListTag>
    );
}

export default function MarkdownRenderer({ markdown, className }: MarkdownRendererProps) {
    const blocks = parseMarkdown(markdown);
    const classNames = ["markdown-renderer", className].filter(Boolean).join(" ");

    return <article className={classNames}>{blocks.map(renderBlock)}</article>;
}
