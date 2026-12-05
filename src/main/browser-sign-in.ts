import { createHash } from 'node:crypto';

import type { Session } from 'electron';

import { filterCookiesForHost, type CookieRecord } from '@shared/cookies';
import { GOOGLE_SESSION_PATTERN } from '@shared/google-auth';
import type { BrowserSignInResult } from '@shared/ipc';

import { writeImportedCookie } from './cookie-import';
import { fingerprintGoogleSession } from './google-auth';
import { readSafariCookies } from './safari-cookies';

/**
 * The "sign in in the browser, the browser hands the session back" flow, for
 * services whose only login path needs passkeys (they cannot complete inside
 * Electron). The app opens the service in Safari, then watches Safari's cookie
 * store and imports the service's cookies as soon as the login writes them.
 *
 * Limitations, by design: macOS only, needs Full Disk Access, and the result is
 * a cookie snapshot rather than an SSO handoff.
 */

export interface SafariImportResult {
  imported: number;
  matched: number;
  host: string;
  /** True when a session cookie (not just a device id) was among them. */
  hasSession: boolean;
  /** Fingerprint of the session cookies that were imported; see below. */
  sessionKey?: string;
  error?: 'denied' | 'missing' | 'unreadable' | 'none';
}

/** The cookie fields a session fingerprint needs; Electron's `Cookie` fits. */
export interface SessionCookieLike {
  name: string;
  value: string;
  domain?: string;
  path?: string;
  expirationDate?: number;
}

/**
 * Stable, non-reversible identity of the *login* behind a cookie jar.
 *
 * Used to answer one question: is this the same session the tab was already
 * given? A sign-in that was rejected once must not be handed back forever —
 * that is what made ChatGPT bounce between "session expired" and the same
 * imported cookies, with no way to reach a real login.
 *
 * The expiry is deliberately not part of it: a session cookie copied into the
 * app (no expiry) and the same token refreshed in place (with an expiry) are
 * one login, not two. Values are hashed so a fingerprint can be kept in memory
 * and written to the log without ever exposing the token.
 */
export function sessionCookieFingerprint(
  cookies: SessionCookieLike[],
  pattern: RegExp
): string {
  const parts = cookies
    .filter((cookie) => pattern.test(cookie.name))
    // Electron normalizes a domain cookie as ".example.com", while Safari's
    // store (and a `CookieRecord` read from it) drops the dot. Without this,
    // the same login hashes to two different keys and a rejected session is
    // imported again.
    .map((cookie) => {
      const domain = (cookie.domain ?? '').replace(/^\./, '').toLowerCase();
      return `${domain}|${cookie.path ?? '/'}|${cookie.name}|${cookie.value}`;
    })
    .sort();
  if (parts.length === 0) return '';
  return createHash('sha256').update(parts.join('\n')).digest('hex').slice(0, 16);
}

/**
 * Cookies that mean "this is the session", as opposed to a device id or cache.
 * `session-token` is ChatGPT's name; `auth-token` (chunked as `auth-token.0`
 * when large) is what Supabase-backed services write — seedance.ai's
 * `sb-<ref>-auth-token` was never recognised, so the handoff waited out its
 * whole deadline. Its `-code-verifier` sibling must not count: it is written
 * when the OAuth flow starts, before anybody is signed in. Services that name
 * the cookie differently declare their own pattern in
 * `ProviderConfig.sessionCookiePattern`.
 */
export const DEFAULT_SESSION_COOKIE_PATTERN = 'session-token|(^|\\.)session$|auth-token(\\.\\d+)?$';

/** Compiles a provider's session-cookie rule, falling back to the default. */
export function compileSessionCookiePattern(source?: string): RegExp {
  if (source) {
    try {
      return new RegExp(source, 'i');
    } catch {
      /* a broken pattern must not disable the handoff */
    }
  }
  return new RegExp(DEFAULT_SESSION_COOKIE_PATTERN, 'i');
}

async function writeMatching(session: Session, cookies: CookieRecord[]): Promise<number> {
  let imported = 0;
  for (const cookie of cookies) {
    if (await writeImportedCookie(session, cookie)) imported += 1;
  }
  if (imported > 0) {
    try { await session.cookies.flushStore(); } catch { /* best effort */ }
  }
  return imported;
}

/**
 * One-shot import of whatever Safari currently has for the host. Used by the
 * "take the session now" button and when the browser is already signed in, so
 * the user does not have to repeat a login that already happened.
 */
export async function importSafariSessionNow(
  session: Session,
  host: string,
  sessionCookiePattern?: string
): Promise<SafariImportResult> {
  const read = readSafariCookies();
  if (read.error) return { imported: 0, matched: 0, host, hasSession: false, error: read.error };

  const matching = filterCookiesForHost(read.cookies, host);
  if (matching.length === 0) {
    return { imported: 0, matched: 0, host, hasSession: false, error: 'none' };
  }

  const pattern = compileSessionCookiePattern(sessionCookiePattern);
  const hasSession = matching.some((cookie) => pattern.test(cookie.name));
  const sessionKey = sessionCookieFingerprint(matching, pattern) || undefined;
  const imported = await writeMatching(session, matching);
  return { imported, matched: matching.length, host, hasSession, ...(sessionKey ? { sessionKey } : {}) };
}

export type SessionProbe = 'signed-in' | 'signed-out' | 'unknown';

/**
 * Asks a service whether the cookies in a session are a live login.
 *
 * `signed-out` is only reported for a clear answer: a 200 with JSON that has no
 * user in it. Everything else — a network error, a Cloudflare page, a redirect,
 * an unknown shape — is `unknown`, and the caller keeps its old behaviour. A
 * false "signed-out" would send the user to the browser for nothing, so the
 * check fails open.
 */
export async function probeSession(session: Session, url: string): Promise<SessionProbe> {
  if (typeof session.fetch !== 'function') return 'unknown';
  try {
    const response = await session.fetch(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(3_000)
    });
    if (response.status !== 200) return 'unknown';
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return 'unknown';
    const record = payload as Record<string, unknown>;
    const user = record.user;
    return user && typeof user === 'object' ? 'signed-in' : 'signed-out';
  } catch {
    return 'unknown';
  }
}

/**
 * Fingerprint of the session Safari holds for a host, without writing anything.
 * Used when a tab is reset: the session it just dropped must not be imported
 * back on the next attempt, or "reset login" can never reach a new login.
 */
export function readSafariSessionKey(host: string, sessionCookiePattern?: string): string | undefined {
  const read = readSafariCookies();
  if (read.error) return undefined;
  const matching = filterCookiesForHost(read.cookies, host);
  const key = sessionCookieFingerprint(matching, compileSessionCookiePattern(sessionCookiePattern));
  return key || undefined;
}

function isGoogleHost(domain: string | undefined): boolean {
  const host = (domain ?? '').replace(/^\./, '').toLowerCase();
  return host === 'google.com' || host.endsWith('.google.com');
}

export interface SafariGoogleSession {
  /** Every google.com cookie Safari holds, in store order. */
  cookies: CookieRecord[];
  /** Fingerprint of the login behind them, when one is signed in. */
  session?: string;
}

export interface SafariGoogleStatus {
  /** `unknown` means the store could not be read, not that it is empty. */
  state: 'signed-in' | 'signed-out' | 'unknown';
  /** Every google.com cookie Safari holds; empty unless `signed-in`. */
  cookies: CookieRecord[];
  /** Fingerprint of the login behind them, when one is signed in. */
  session?: string;
  error?: 'missing' | 'denied' | 'unreadable';
}

/**
 * Whether the browser itself is signed in to Google right now.
 *
 * The vault is a snapshot of this jar; this is the live answer. Callers use it
 * so a snapshot cannot outlive the login it came from — after the user signs out
 * of Google in Safari, or clears its cookies, answering from the vault would
 * hide the sign-in instead of doing it.
 */
export function readSafariGoogleState(): SafariGoogleStatus {
  const read = readSafariCookies();
  if (read.error === 'denied' || read.error === 'unreadable') {
    return { state: 'unknown', cookies: [], error: read.error };
  }

  const google = read.cookies.filter((cookie) => isGoogleHost(cookie.domain));
  const pattern = compileSessionCookiePattern(GOOGLE_SESSION_PATTERN);
  if (!google.some((cookie) => pattern.test(cookie.name))) {
    return { state: 'signed-out', cookies: [] };
  }

  return { state: 'signed-in', cookies: google, session: fingerprintGoogleSession(google) };
}

/**
 * Reads the Google session Safari currently holds, without writing anything.
 *
 * The entire jar is returned on purpose: Google keeps the extra accounts
 * server-side behind this one login, so a partial copy would lose them and the
 * account chooser would disappear. An empty list means Safari is not signed in
 * to Google — or the store could not be read at all.
 */
export function readSafariGoogleSession(): SafariGoogleSession {
  const status = readSafariGoogleState();
  return { cookies: status.cookies, session: status.session };
}

/** Writes a cookie set into an app session (used to take the live login). */
export async function importSafariCookies(target: Session, cookies: CookieRecord[]): Promise<number> {
  if (cookies.length === 0) return 0;
  return writeMatching(target, cookies);
}

/** Writes a Google cookie set into the app's own vault partition. */
export async function importSafariGoogleSession(vault: Session, cookies: CookieRecord[]): Promise<number> {
  return importSafariCookies(vault, cookies);
}

export interface WatchOptions {
  tabId: string;
  host: string;
  session: Session;
  onDone: (result: BrowserSignInResult) => void;
  /** The service's "signed in" cookie rule; defaults to the ChatGPT one. */
  sessionCookiePattern?: string;
  /**
   * Wait for a session *different* from the one Safari already had. Set when
   * the tab was given that exact session before and the service rejected it:
   * importing it again would end the watch on the same dead login.
   */
  requireNewSession?: boolean;
  /** Poll interval; tests shrink it. */
  pollMs?: number;
  /** Give up after this long without a new cookie. */
  deadlineMs?: number;
  /** Diagnostics: called on start, denial, timeout and import. */
  onEvent?: (message: string) => void;
}

const POLL_MS = 1500;
const DEADLINE_MS = 10 * 60 * 1000;

const cookieKey = (cookie: CookieRecord): string =>
  `${cookie.domain}|${cookie.path}|${cookie.name}`;

/**
 * ` (name, name, …)` for the diagnostics log. Cookie names only — values are
 * never written anywhere.
 */
function describeCookieNames(cookies: CookieRecord[]): string {
  if (cookies.length === 0) return '';
  const names = [...new Set(cookies.map((cookie) => cookie.name))].slice(0, 12);
  return ` (${names.join(', ')})`;
}

/**
 * Starts watching for a new session. Returns a cancel function; the watcher
 * stops itself after the first successful import, on a missing Full Disk Access
 * grant, or when the deadline passes.
 */
export function watchSafariSession(options: WatchOptions): () => void {
  const { tabId, host, session, onDone } = options;
  const pollMs = options.pollMs ?? POLL_MS;
  const deadlineMs = options.deadlineMs ?? DEADLINE_MS;
  const sessionPattern = compileSessionCookiePattern(options.sessionCookiePattern);

  const log = options.onEvent ?? (() => undefined);
  const baseline = readSafariCookies();
  if (baseline.error === 'denied') {
    log(`denied while reading Safari cookies (host ${host})`);
    onDone({ tabId, state: 'denied', host });
    return () => undefined;
  }

  const baselineMatching = filterCookiesForHost(baseline.cookies, host);
  log(
    `start host=${host} baseline=${baselineMatching.length} (${baseline.error ?? 'ok'})`
    + describeCookieNames(baselineMatching)
  );

  // Cookies that existed before the browser login must not count as new ones.
  const known = new Set(baselineMatching.map(cookieKey));
  const baselineSessionKey = sessionCookieFingerprint(baselineMatching, sessionPattern);

  let finished = false;
  let lastWaitingLog = 0;
  let lastSessionNotice = 0;
  let timer: NodeJS.Timeout | undefined;
  let deadline: NodeJS.Timeout | undefined;

  const stop = (): void => {
    finished = true;
    if (timer) clearInterval(timer);
    if (deadline) clearTimeout(deadline);
  };

  const finish = (result: BrowserSignInResult): void => {
    if (finished) return;
    stop();
    onDone(result);
  };

  const poll = async (): Promise<void> => {
    if (finished) return;

    const read = readSafariCookies();
    if (read.error === 'denied') {
      finish({ tabId, state: 'denied', host });
      return;
    }

    const matching = filterCookiesForHost(read.cookies, host);

    // Device ids, cache markers and Cloudflare cookies appear the moment the
    // browser opens the page. They are not a login: importing them would reload
    // the tab, end the watch and miss the session that arrives a minute later.
    if (!matching.some((cookie) => sessionPattern.test(cookie.name))) {
      const fresh = matching.filter((cookie) => !known.has(cookieKey(cookie)));
      if (fresh.length > 0 && fresh.length !== lastWaitingLog) {
        lastWaitingLog = fresh.length;
        // Names only, never values: this is what makes a missing per-provider
        // session rule visible in the log instead of guessing at it.
        log(`waiting: ${fresh.length} new cookie(s), no session yet${describeCookieNames(fresh)}`);
      }
      return;
    }

    // The session is there, but it is the one that already failed: keep waiting
    // for a real sign-in instead of importing the same dead token again.
    if (
      options.requireNewSession
      && baselineSessionKey
      && sessionCookieFingerprint(matching, sessionPattern) === baselineSessionKey
    ) {
      if (lastSessionNotice === 0) {
        lastSessionNotice = Date.now();
        log(`waiting: Safari still has the session that was already rejected for ${host}`);
      }
      return;
    }

    // Write the whole matching set, not just the new cookies: the browser may
    // also have refreshed the session token in place.
    const imported = await writeMatching(session, matching);
    if (imported === 0) return;

    log(`imported ${imported} of ${matching.length} cookies for ${host}`);
    finish({ tabId, state: 'imported', imported, host });
  };

  timer = setInterval(() => { void poll(); }, pollMs);
  deadline = setTimeout(() => {
    log(`timeout after ${Math.round(deadlineMs / 1000)}s (last known ${known.size} cookies)`);
    finish({ tabId, state: 'timeout', host });
  }, deadlineMs);

  // Safari is already signed in: take that session instead of waiting for a new
  // login that would never happen. Not when that session is the rejected one.
  if (!options.requireNewSession && baselineMatching.some((cookie) => sessionPattern.test(cookie.name))) {
    log('Safari already holds a session for this host');
    void writeMatching(session, baselineMatching).then((imported) => {
      log(`imported ${imported} from the existing Safari session`);
      if (imported > 0) finish({ tabId, state: 'imported', imported, host });
    });
  }

  return stop;
}
