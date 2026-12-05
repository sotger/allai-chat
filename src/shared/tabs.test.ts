import { describe, expect, it } from 'vitest';

import { createServiceTab, normalizeServiceUrl, tabHistoryEnabled } from './tabs';

describe('createServiceTab', () => {
  it('creates a tab from a known provider', () => {
    const tab = createServiceTab({
      id: 'tab-1',
      providerId: 'gemini',
      existingCount: 0,
      now: new Date('2026-01-01T00:00:00Z')
    });

    expect(tab).toMatchObject({
      id: 'tab-1',
      providerId: 'gemini',
      label: 'Gemini',
      url: 'https://gemini.google.com/app',
      partition: 'persist:service-tab-1',
      color: '#4ecdc4',
      icon: 'Ge',
      createdAt: '2026-01-01T00:00:00.000Z'
    });
  });

  it('numbers extra tabs of the same provider', () => {
    const tab = createServiceTab({ id: 'tab-2', providerId: 'chatgpt', existingCount: 1 });
    expect(tab.label).toBe('ChatGPT 2');
  });

  it('keeps an explicit label and normalizes the custom URL', () => {
    const tab = createServiceTab({
      id: 'tab-3',
      providerId: 'custom',
      customUrl: 'example.com/chat',
      label: 'Work assistant',
      existingCount: 0
    });

    expect(tab.label).toBe('Work assistant');
    expect(tab.url).toBe('https://example.com/chat');
  });

  it('gives every tab a unique partition', () => {
    const first = createServiceTab({ id: 'a', providerId: 'claude', existingCount: 0 });
    const second = createServiceTab({ id: 'b', providerId: 'claude', existingCount: 1 });
    expect(first.partition).not.toBe(second.partition);
  });

  it('rejects a custom tab without a URL', () => {
    expect(() => createServiceTab({ id: 'tab-4', providerId: 'custom', existingCount: 0 }))
      .toThrow(/URL is required/);
  });
});

describe('tabHistoryEnabled', () => {
  it('indexes a built-in chat service by default', () => {
    const tab = createServiceTab({ id: 'tab-5', providerId: 'claude', existingCount: 0 });
    expect(tab.historyEnabled).toBe(true);
    expect(tabHistoryEnabled(tab)).toBe(true);
  });

  it('keeps a custom URL out of the index until it is switched on', () => {
    // A stem separator lists its jobs as links with ids; harvesting them turned
    // the user's separations into "conversations".
    const tab = createServiceTab({ id: 'tab-6', providerId: 'custom', customUrl: 'mvsep.com', existingCount: 0 });
    expect(tabHistoryEnabled(tab)).toBe(false);
    expect(tabHistoryEnabled({ ...tab, historyEnabled: true })).toBe(true);
  });

  it('treats tabs saved before the flag existed as chat services', () => {
    const tab = createServiceTab({ id: 'tab-7', providerId: 'gemini', existingCount: 0 });
    const { historyEnabled: _flag, ...legacy } = tab;
    expect(tabHistoryEnabled(legacy)).toBe(true);
  });

  it('keeps a media generator out of the index by default', () => {
    // Suno and Seedance list songs and renders, not conversations.
    const tab = createServiceTab({ id: 'tab-8', providerId: 'suno', existingCount: 0 });
    expect(tab.historyEnabled).toBe(false);
    expect(tabHistoryEnabled(tab)).toBe(false);
    expect(tabHistoryEnabled({ ...tab, historyEnabled: true })).toBe(true);
  });
});

describe('normalizeServiceUrl', () => {
  it('adds https to a bare host', () => {
    expect(normalizeServiceUrl('chat.example.com')).toBe('https://chat.example.com');
  });

  it('keeps an explicit scheme', () => {
    expect(normalizeServiceUrl('http://localhost:3000')).toBe('http://localhost:3000');
  });

  it('trims whitespace and keeps empty input empty', () => {
    expect(normalizeServiceUrl('  https://a.b  ')).toBe('https://a.b');
    expect(normalizeServiceUrl('   ')).toBe('');
  });
});
