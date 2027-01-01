import React from 'react';
import { parseMarkdown, type InlineToken } from '../utils/markdown';

interface MarkdownViewProps {
  content: string;
  className?: string;
}

function renderInlineTokens(tokens: InlineToken[]): React.ReactNode[] {
  return tokens.map((token, idx) => {
    switch (token.type) {
      case 'strong':
        return (
          <strong key={idx} className="font-semibold text-[#111827]">
            {token.value}
          </strong>
        );
      case 'em':
        return (
          <em key={idx} className="italic">
            {token.value}
          </em>
        );
      case 'code':
        return (
          <code
            key={idx}
            className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-[0.85em] text-[#111827]"
          >
            {token.value}
          </code>
        );
      case 'link': {
        const isExternal = token.href.startsWith('http');
        return (
          <a
            key={idx}
            href={token.href}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="font-medium text-[#0F3D2E] underline decoration-[#0F3D2E]/40 underline-offset-2 hover:decoration-[#0F3D2E]"
          >
            {token.label}
          </a>
        );
      }
      default:
        return <React.Fragment key={idx}>{token.value}</React.Fragment>;
    }
  });
}

export const MarkdownView: React.FC<MarkdownViewProps> = ({ content, className = '' }) => {
  const blocks = parseMarkdown(content);

  return (
    <div className={`space-y-4 text-[15px] leading-relaxed text-[#374151] ${className}`}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          if (block.level === 1) {
            return (
              <h2
                key={index}
                className="pt-2 text-xl font-bold tracking-tight text-[#111827]"
              >
                {renderInlineTokens(block.tokens)}
              </h2>
            );
          }
          if (block.level === 2) {
            return (
              <h3
                key={index}
                className="pt-2 text-lg font-bold tracking-tight text-[#111827]"
              >
                {renderInlineTokens(block.tokens)}
              </h3>
            );
          }
          return (
            <h4 key={index} className="pt-1 text-base font-semibold text-[#111827]">
              {renderInlineTokens(block.tokens)}
            </h4>
          );
        }

        if (block.type === 'list') {
          return (
            <ul key={index} className="list-disc space-y-1.5 pl-5 text-[#374151]">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineTokens(item)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={index}
              className="border-l-2 border-[#0F3D2E] bg-[#F7F8FA] px-4 py-3 text-sm font-medium text-[#111827]"
            >
              {renderInlineTokens(block.tokens)}
            </blockquote>
          );
        }

        return <p key={index}>{renderInlineTokens(block.tokens)}</p>;
      })}
    </div>
  );
};
