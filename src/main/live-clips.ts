import type { WebContents } from 'electron';
import { v4 as uuid } from 'uuid';

import {
  advanceDetector,
  clipTextFromSample,
  createDetector,
  type LiveClip,
  type LiveDetectorState
} from '@shared/live-capture';
import type { ServiceTab } from '@shared/types';

export type { LiveClip };

interface LiveEntry {
  clip: LiveClip;
  detector: LiveDetectorState;
  timer?: ReturnType<typeof setInterval>;
  deadline: number;
  busy: boolean;
}

export type LiveStartError = 'busy' | 'limit' | 'unreadable';

/** Polling every 900 ms keeps two flat samples ≈ 2 s after the last growth. */
const POLL_MS = 900;
/** A clip that never settles is abandoned; the user can still take it by hand. */
const TTL_MS = 5 * 60_000;
const PREVIEW_CHARS = 400;
const TEXT_MAX = 200_000;
const MAX_CLIPS = 6;

const BASELINE_SCRIPT = `(() => {
  const root = document.querySelector('main, [role="main"]') || document.body;
  return root ? String(root.innerText || '').length : 0;
})()`;

/**
 * Reads the conversation text and, separately, whether the page still shows a
 * "stop generating" control. Only the second one is the site's own opinion that
 * the answer is finished, which is why the detector requires `stop === false`.
 * Labels are matched, not selectors: every chat UI labels that button.
 */
function probeScript(baseline: number): string {
  return `(() => {
  const root = document.querySelector('main, [role="main"]') || document.body;
  const text = root ? String(root.innerText || '') : '';
  const stopLabels = /^(stop|stop generating|stop streaming|stop responding|stop response|остановить|остановить генерацию|停止|停止生成|停止响应)$/i;
  const stopInline = /stop (generating|streaming|responding|response)/i;
  const visible = (el) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const style = getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  };
  let stop = false;
  for (const el of document.querySelectorAll('button, [role="button"], [aria-label]')) {
    const label = String(el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || '')
      .replace(/\\s+/g, ' ')
      .trim();
    if (!label || label.length > 48) continue;
    if (!stopLabels.test(label) && !stopInline.test(label)) continue;
    if (!visible(el)) continue;
    stop = true;
    break;
  }
  return { length: text.length, delta: text.slice(${Math.max(0, Math.floor(baseline))}), stop };
})()`;
}

interface ProbeResult {
  length: number;
  delta: string;
  stop: boolean;
}

/**
 * Watches one capture per tab and turns "the model is writing" into a state the
 * panel can show. Every public method is safe when the tab is gone: a closed or
 * navigated tab ends the capture with whatever was collected.
 */
export class LiveClips {
  private entries = new Map<string, LiveEntry>();
  private onChange: ((clips: LiveClip[]) => void) | undefined;

  setOnChange(listener: (clips: LiveClip[]) => void): void {
    this.onChange = listener;
  }

  list(): LiveClip[] {
    return [...this.entries.values()]
      .map((entry) => entry.clip)
      .sort((a, b) => b.startedAt - a.startedAt);
  }

  get(id: string): LiveClip | undefined {
    return this.entries.get(id)?.clip;
  }

  /**
   * True while this tab is actually being read. A finished clip does not count:
   * it is waiting to be pasted, and the user may start another capture.
   */
  isCapturing(tabId: string): boolean {
    return [...this.entries.values()]
      .some((entry) => entry.clip.tabId === tabId && entry.clip.state !== 'ready');
  }

  /**
   * Starts a capture for one tab. The baseline is read *before* the watcher is
   * registered: it is the length of the conversation as it is now, and the clip
   * is everything that appears after it. Read it later and the answer would be
   * part of its own baseline.
   */
  async start(tab: ServiceTab, contents: WebContents): Promise<LiveClip | { error: LiveStartError }> {
    if (this.isCapturing(tab.id)) return { error: 'busy' };
    if (this.entries.size >= MAX_CLIPS) return { error: 'limit' };

    let baseline = 0;
    try {
      baseline = Number(await contents.executeJavaScript(BASELINE_SCRIPT)) || 0;
    } catch {
      return { error: 'unreadable' };
    }

    const now = Date.now();
    const clip: LiveClip = {
      id: uuid(),
      tabId: tab.id,
      tabLabel: tab.label,
      state: 'waiting',
      preview: '',
      text: '',
      characters: 0,
      startedAt: now,
      updatedAt: now
    };

    const entry: LiveEntry = {
      clip,
      detector: createDetector(baseline),
      deadline: now + TTL_MS,
      busy: false
    };
    this.entries.set(clip.id, entry);
    entry.timer = setInterval(() => { void this.tick(clip.id, contents); }, POLL_MS);
    this.emit();
    return clip;
  }

  /** "Take it now": one probe, whatever is there becomes the clip. */
  async takeNow(id: string, contents: WebContents | undefined): Promise<LiveClip | undefined> {
    const entry = this.entries.get(id);
    if (!entry) return undefined;
    if (!contents || contents.isDestroyed()) {
      this.finish(entry, entry.clip.preview, 'The tab is no longer open.', true);
      return this.get(id);
    }
    const sample = await this.probe(contents, entry.detector.baseline);
    const text = sample ? clipTextFromSample(sample) : entry.clip.preview;
    this.finish(entry, text, text ? undefined : 'Nothing to take yet.', true);
    return this.get(id);
  }

  dismiss(id: string): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    this.stop(entry);
    this.entries.delete(id);
    this.emit();
  }

  /** A closed tab must not leave a ghost card behind. */
  clearForTab(tabId: string): void {
    let changed = false;
    for (const [id, entry] of this.entries) {
      if (entry.clip.tabId !== tabId) continue;
      this.stop(entry);
      this.entries.delete(id);
      changed = true;
    }
    if (changed) this.emit();
  }

  dispose(): void {
    for (const entry of this.entries.values()) this.stop(entry);
    this.entries.clear();
  }

  private async tick(id: string, contents: WebContents): Promise<void> {
    const entry = this.entries.get(id);
    if (!entry || entry.busy) return;
    if (entry.clip.state === 'ready') return;

    if (contents.isDestroyed()) {
      this.finish(entry, entry.clip.preview, 'The tab was closed.', true);
      return;
    }

    if (Date.now() > entry.deadline) {
      const text = entry.clip.preview;
      this.finish(entry, text, text
        ? 'Stopped after 5 minutes; this is what was collected.'
        : 'The page never produced an answer.', true);
      return;
    }

    entry.busy = true;
    try {
      const sample = await this.probe(contents, entry.detector.baseline);
      if (!sample) {
        this.finish(entry, entry.clip.preview, 'The page stopped responding.', true);
        return;
      }

      const step = advanceDetector(entry.detector, { ...sample, at: Date.now() });
      entry.detector = step.state;
      const text = clipTextFromSample(sample);

      if (step.phase === 'ready') {
        this.finish(entry, text);
        return;
      }

      entry.clip = {
        ...entry.clip,
        state: step.phase,
        characters: text.length,
        preview: text.slice(0, PREVIEW_CHARS),
        updatedAt: Date.now()
      };
      this.emit();
    } catch {
      this.finish(entry, entry.clip.preview, 'The page stopped responding.', true);
    } finally {
      const current = this.entries.get(id);
      if (current) current.busy = false;
    }
  }

  private async probe(contents: WebContents, baseline: number): Promise<ProbeResult | undefined> {
    try {
      const result = await contents.executeJavaScript(probeScript(baseline)) as ProbeResult;
      if (!result || typeof result.length !== 'number') return undefined;
      return {
        length: Number(result.length) || 0,
        delta: typeof result.delta === 'string' ? result.delta.slice(0, TEXT_MAX) : '',
        stop: result.stop === true
      };
    } catch {
      return undefined;
    }
  }

  private finish(entry: LiveEntry, rawText: string, note?: string, forced = false): void {
    this.stop(entry);
    const text = rawText.trim().slice(0, TEXT_MAX);
    if (!text) {
      this.entries.delete(entry.clip.id);
      this.emit();
      return;
    }
    entry.clip = {
      ...entry.clip,
      state: 'ready',
      text,
      preview: text.slice(0, PREVIEW_CHARS),
      characters: text.length,
      updatedAt: Date.now(),
      ...(forced ? { forced: true } : {}),
      ...(note ? { note } : {})
    };
    this.emit();
  }

  private stop(entry: LiveEntry): void {
    if (entry.timer) {
      clearInterval(entry.timer);
      entry.timer = undefined;
    }
  }

  private emit(): void {
    this.onChange?.(this.list());
  }
}
