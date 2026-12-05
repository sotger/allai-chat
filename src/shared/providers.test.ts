import { describe, expect, it } from 'vitest';

import { PROVIDER_CONFIGS, PROVIDER_LIST, RETIRED_PROVIDER_LIST } from './providers';

describe('provider configs', () => {
  it('every provider has the required fields', () => {
    for (const config of Object.values(PROVIDER_CONFIGS)) {
      expect(config.id).toBeTruthy();
      expect(config.displayName).toBeTruthy();
      expect(config.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(config.icon).toBeTruthy();
    }
  });

  it('all known providers have an https url', () => {
    for (const id of PROVIDER_LIST) {
      if (id === 'custom') continue;
      expect(PROVIDER_CONFIGS[id].url).toMatch(/^https:\/\//);
    }
  });

  it('every built-in provider has an https new-chat address', () => {
    for (const id of [...PROVIDER_LIST, ...RETIRED_PROVIDER_LIST]) {
      if (id === 'custom') continue;
      expect(PROVIDER_CONFIGS[id].newChatUrl).toMatch(/^https:\/\//);
    }
    expect(PROVIDER_CONFIGS.claude.newChatUrl).toBe('https://claude.ai/new');
  });

  it('the provider list covers every offered or retired provider', () => {
    expect(new Set([...PROVIDER_LIST, ...RETIRED_PROVIDER_LIST])).toEqual(new Set(Object.keys(PROVIDER_CONFIGS)));
  });

  it('provider ids are unique in the list', () => {
    expect(new Set(PROVIDER_LIST).size).toBe(PROVIDER_LIST.length);
  });

  it('does not offer retired providers anywhere on the board', () => {
    for (const id of RETIRED_PROVIDER_LIST) {
      expect(PROVIDER_LIST).not.toContain(id);
    }
  });

  it('keeps media generators out of the history index', () => {
    for (const id of ['suno', 'seedance', 'sora', 'midjourney', 'runway', 'kling', 'elevenlabs'] as const) {
      expect(PROVIDER_CONFIGS[id].historyEnabled).toBe(false);
    }
    expect(PROVIDER_CONFIGS.chatgpt.historyEnabled).toBeUndefined();
  });
});
