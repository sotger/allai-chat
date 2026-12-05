import { GOOGLE_AUTH_COOKIE_NAMES } from './google-auth';
import type { ProviderConfig, ProviderId } from './types';

/** AI services available in the "add service" dialog. */
export const PROVIDER_CONFIGS: Record<ProviderId, ProviderConfig> = {
  chatgpt: {
    id: 'chatgpt',
    displayName: 'ChatGPT',
    url: 'https://chatgpt.com',
    color: '#10a37f',
    icon: 'G',
    newChatUrl: 'https://chatgpt.com/',
    // Opens the same "Continue with Apple" route the dialog uses; the state and
    // nonce are then Safari's own, not the tab's.
    passkeySignInUrl: 'https://chatgpt.com/auth/login_with?connection=apple',
    signInUrl: 'https://chatgpt.com/auth/login',
    // Answers `{user: …}` while the session cookie is accepted, `{}` when it
    // has expired — the difference "Your session expired" cannot give us.
    sessionProbeUrl: 'https://chatgpt.com/api/auth/session'
  },
  claude: {
    id: 'claude',
    displayName: 'Claude',
    url: 'https://claude.ai',
    color: '#d4a574',
    icon: 'C',
    newChatUrl: 'https://claude.ai/new',
    // Claude's own session cookie; it does not contain "session-token".
    sessionCookiePattern: '^sessionKey$'
  },
  gemini: {
    id: 'gemini',
    displayName: 'Gemini',
    url: 'https://gemini.google.com/app',
    color: '#4ecdc4',
    icon: 'Ge',
    newChatUrl: 'https://gemini.google.com/app',
    // Gemini is signed in through Google's own session cookies on .google.com,
    // which also apply to gemini.google.com (parent-domain match).
    sessionCookiePattern: `^(?:${GOOGLE_AUTH_COOKIE_NAMES.join('|')})$`
  },
  copilot: {
    id: 'copilot',
    displayName: 'Copilot',
    url: 'https://copilot.microsoft.com',
    color: '#7c3aed',
    icon: 'Co',
    newChatUrl: 'https://copilot.microsoft.com/'
  },
  perplexity: {
    id: 'perplexity',
    displayName: 'Perplexity',
    url: 'https://www.perplexity.ai',
    color: '#f472b6',
    icon: 'P',
    newChatUrl: 'https://www.perplexity.ai/'
  },
  deepseek: {
    id: 'deepseek',
    displayName: 'DeepSeek',
    url: 'https://chat.deepseek.com',
    color: '#58a6ff',
    icon: 'D',
    newChatUrl: 'https://chat.deepseek.com/'
  },
  grok: {
    id: 'grok',
    displayName: 'Grok',
    url: 'https://grok.com',
    color: '#fbbf24',
    icon: 'Gk',
    newChatUrl: 'https://grok.com/',
    // Verified on a real login 2026-11-25: grok.com keeps the session in `sso`
    // (plus its `sso-rw` mirror), not in anything named like "session".
    sessionCookiePattern: '^sso(-rw)?$'
  },
  huggingchat: {
    id: 'huggingchat',
    displayName: 'HuggingChat',
    url: 'https://huggingface.co/chat',
    color: '#ff6b35',
    icon: 'H',
    newChatUrl: 'https://huggingface.co/chat/'
  },
  kimi: {
    id: 'kimi',
    displayName: 'Kimi',
    url: 'https://kimi.moonshot.cn',
    color: '#6366f1',
    icon: 'Ki',
    newChatUrl: 'https://kimi.moonshot.cn/'
  },
  glm: {
    id: 'glm',
    displayName: 'ChatGLM',
    url: 'https://chatglm.cn',
    color: '#22c55e',
    icon: 'GL',
    newChatUrl: 'https://chatglm.cn/'
  },
  mistral: {
    id: 'mistral',
    displayName: 'Mistral Vibe',
    url: 'https://chat.mistral.ai',
    color: '#f97316',
    icon: 'Mi',
    newChatUrl: 'https://chat.mistral.ai/chat'
  },
  you: {
    id: 'you',
    displayName: 'You.com',
    url: 'https://you.com',
    color: '#06b6d4',
    icon: 'Y',
    newChatUrl: 'https://you.com/'
  },
  phind: {
    id: 'phind',
    displayName: 'Phind',
    url: 'https://www.phind.com',
    color: '#a855f7',
    icon: 'Ph',
    newChatUrl: 'https://www.phind.com/'
  },
  poe: {
    id: 'poe',
    displayName: 'Poe',
    url: 'https://poe.com',
    color: '#84cc16',
    icon: 'Po',
    newChatUrl: 'https://poe.com/'
  },
  suno: {
    id: 'suno',
    displayName: 'Suno',
    url: 'https://suno.com',
    color: '#ef4444',
    icon: 'Su',
    // The song editor, not the profile page: `suno.com/create` is where a
    // prompt field exists, so relay and "send to" land somewhere usable.
    newChatUrl: 'https://suno.com/create',
    // Music jobs, not conversations — keep new tabs out of the history index.
    historyEnabled: false
  },
  seedance: {
    id: 'seedance',
    displayName: 'Seedance',
    url: 'https://www.seedance.ai',
    color: '#06b6d4',
    icon: 'Sd',
    newChatUrl: 'https://www.seedance.ai/en/text-to-video-ai',
    historyEnabled: false
  },
  sora: {
    id: 'sora',
    displayName: 'Sora',
    url: 'https://sora.chatgpt.com',
    color: '#0ea5e9',
    icon: 'So',
    newChatUrl: 'https://sora.chatgpt.com/',
    historyEnabled: false
  },
  midjourney: {
    id: 'midjourney',
    displayName: 'Midjourney',
    url: 'https://www.midjourney.com',
    color: '#5865f2',
    icon: 'Mj',
    newChatUrl: 'https://www.midjourney.com/imagine',
    historyEnabled: false
  },
  runway: {
    id: 'runway',
    displayName: 'Runway',
    url: 'https://app.runwayml.com',
    color: '#10b981',
    icon: 'Rw',
    newChatUrl: 'https://app.runwayml.com/',
    historyEnabled: false
  },
  kling: {
    id: 'kling',
    displayName: 'Kling',
    url: 'https://kling.ai/app',
    color: '#f43f5e',
    icon: 'Kl',
    newChatUrl: 'https://kling.ai/app/',
    historyEnabled: false
  },
  elevenlabs: {
    id: 'elevenlabs',
    displayName: 'ElevenLabs',
    url: 'https://elevenlabs.io',
    color: '#d946ef',
    icon: 'El',
    newChatUrl: 'https://elevenlabs.io/app/speech-synthesis',
    historyEnabled: false
  },
  custom: {
    id: 'custom',
    displayName: 'Custom URL',
    url: '',
    color: '#8b949e',
    icon: '+'
  }
};

export const PROVIDER_LIST: ProviderId[] = [
  'chatgpt', 'claude', 'gemini', 'copilot', 'perplexity', 'deepseek', 'grok', 'huggingchat',
  'mistral', 'phind', 'poe', 'suno', 'seedance', 'sora', 'midjourney', 'runway', 'kling',
  'elevenlabs', 'custom'
];

/**
 * Providers that are no longer offered in "Add service" but must stay in
 * PROVIDER_CONFIGS so tabs saved by older versions still resolve: You.com
 * stopped accepting new Chat subscribers, while Kimi and ChatGLM were retired
 * in 2.0 as unused.
 */
export const RETIRED_PROVIDER_LIST: ProviderId[] = ['you', 'kimi', 'glm'];

export function getProviderConfig(id: ProviderId): ProviderConfig {
  return PROVIDER_CONFIGS[id] ?? PROVIDER_CONFIGS.custom;
}
