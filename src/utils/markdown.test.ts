import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMarkdown, sanitizeHref } from './markdown.ts';

test('parseMarkdown parses headings, lists, blockquotes, and bold text safely', () => {
  const md = `## Understanding Cat N & Cat S\n\nEvery lot has a **verified HPI check**.\n\n- Cat N: non-structural\n- Cat S: structural\n\n> Always inspect the auction sheet.`;
  const blocks = parseMarkdown(md);
  assert.equal(blocks.length, 4);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[2].type, 'list');
  assert.equal(blocks[3].type, 'blockquote');
});

test('sanitizeHref neutralises javascript: XSS payloads while preserving https and relative links', () => {
  assert.equal(sanitizeHref('javascript:alert(1)'), '#');
  assert.equal(sanitizeHref('data:text/html,<script>alert(1)</script>'), '#');
  assert.equal(sanitizeHref('https://www.gov.uk/check-mot-history'), 'https://www.gov.uk/check-mot-history');
  assert.equal(sanitizeHref('/guides'), '/guides');
});
