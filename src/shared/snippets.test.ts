import { describe, expect, it } from 'vitest';

import {
  MAX_SNIPPETS,
  SNIPPET_TEXT_MAX,
  cleanClipText,
  createSnippet,
  normalizeSnippets,
  snippetPreview,
  snippetTitle
} from './snippets';

describe('cleanClipText', () => {
  it('normalises line endings and trims the edges', () => {
    expect(cleanClipText('  line one\r\nline two  \n')).toBe('line one\nline two');
  });

  it('strips trailing spaces but keeps indentation', () => {
    // The very first line loses its indent because the whole clip is trimmed.
    expect(cleanClipText('  - item   \n    nested\ttab')).toBe('- item\n    nested\ttab');
  });

  it('collapses runs of blank lines into one', () => {
    expect(cleanClipText('a\n\n\n\n\nb')).toBe('a\n\nb');
  });

  it('caps the length', () => {
    expect(cleanClipText('x'.repeat(SNIPPET_TEXT_MAX + 500)).length).toBe(SNIPPET_TEXT_MAX);
  });

  it('returns an empty string for whitespace-only text', () => {
    expect(cleanClipText('   \n\n\t ')).toBe('');
  });
});

describe('snippetTitle', () => {
  it('uses the first non-empty line, collapsed', () => {
    expect(snippetTitle('\n\n  Hello   there \nsecond')).toBe('Hello there');
  });

  it('adds an ellipsis only when it must cut', () => {
    const long = 'word '.repeat(40);
    const title = snippetTitle(long);
    expect(title.endsWith('…')).toBe(true);
    expect(title.length).toBeLessThanOrEqual(80);
  });

  it('keeps a short title intact', () => {
    expect(snippetTitle('How do I centre a div?')).toBe('How do I centre a div?');
  });
});

describe('snippetPreview', () => {
  it('flattens newlines for a one-line row', () => {
    expect(snippetPreview('a\n\nb   c')).toBe('a b c');
  });

  it('caps the preview', () => {
    expect(snippetPreview('x'.repeat(300), 20)).toHaveLength(20);
  });
});

describe('createSnippet', () => {
  it('builds a snippet with a derived title and timestamps', () => {
    const now = new Date('2026-11-27T10:00:00.000Z');
    const snippet = createSnippet({ id: 'a1', text: '  hello\nworld ', source: 'ChatGPT', now });
    expect(snippet).toEqual({
      id: 'a1',
      title: 'hello',
      text: 'hello\nworld',
      createdAt: '2026-11-27T10:00:00.000Z',
      updatedAt: '2026-11-27T10:00:00.000Z',
      source: 'ChatGPT'
    });
  });

  it('omits the source when it is blank', () => {
    const snippet = createSnippet({ id: 'a2', text: 'text', source: '   ' });
    expect(snippet && 'source' in snippet).toBe(false);
  });

  it('refuses empty text instead of storing a blank clip', () => {
    expect(createSnippet({ id: 'a3', text: '   \n\n ' })).toBeUndefined();
  });

  it('keeps a known colour and drops an unknown one', () => {
    expect(createSnippet({ id: 'a4', text: 'text', color: 'green' })?.color).toBe('green');
    expect(createSnippet({ id: 'a5', text: 'text' })?.color).toBeUndefined();
  });
});

describe('normalizeSnippets', () => {
  it('drops rows that are not usable and keeps the rest', () => {
    const result = normalizeSnippets([
      { id: 'ok', text: 'real text', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
      { id: 'blank', text: '   ', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
      { id: '', text: 'no id', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
      null,
      'nope'
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe('ok');
    expect(result[0]?.title).toBe('real text');
  });

  it('drops duplicate ids', () => {
    const row = { text: 'x', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
    const result = normalizeSnippets([{ ...row, id: 'same' }, { ...row, id: 'same' }]);
    expect(result).toHaveLength(1);
  });

  it('sorts newest first and caps the list', () => {
    const rows = Array.from({ length: MAX_SNIPPETS + 5 }, (_, index) => ({
      id: `id-${index}`,
      text: `text ${index}`,
      createdAt: `2026-01-${String((index % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
      updatedAt: '2026-02-01T00:00:00.000Z'
    }));
    const result = normalizeSnippets(rows);
    expect(result).toHaveLength(MAX_SNIPPETS);
    expect(result[0]!.createdAt >= result[result.length - 1]!.createdAt).toBe(true);
  });

  it('keeps a known colour and forgets an unknown one', () => {
    const row = {
      text: 'x',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z'
    };
    const result = normalizeSnippets([
      { ...row, id: 'painted', color: 'violet' },
      { ...row, id: 'future', color: 'chartreuse' }
    ]);
    const byId = new Map(result.map((snippet) => [snippet.id, snippet]));
    expect(byId.get('painted')?.color).toBe('violet');
    expect(byId.get('future')?.color).toBeUndefined();
  });

  it('returns an empty list for garbage', () => {
    expect(normalizeSnippets(undefined)).toEqual([]);
    expect(normalizeSnippets({})).toEqual([]);
  });
});
