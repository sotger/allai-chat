/**
 * "Live clip": wait for a model to finish its answer, then take the text.
 *
 * There is no reliable "the answer is complete" event on any of these sites, so
 * the detector works from two generic signals:
 *
 *   1. the amount of text in the conversation grows (the answer is arriving),
 *   2. a visible control labelled like "Stop generating" is gone (the page
 *      itself says it is no longer writing).
 *
 * The first signal is a guess, the second one is the site's own state — hence
 * `stop === false` is required before a clip becomes ready. The UI always offers
 * "take it now" as well, because a heuristic must never trap the user. This
 * module is pure so the reasoning is unit-tested instead of only observed.
 */
export type LivePhase = 'waiting' | 'streaming' | 'ready';

export interface LiveSample {
  /** Length of the conversation text currently in the page. */
  length: number;
  /** Text that appeared after the baseline, as reported by the page. */
  delta: string;
  /** A "stop generating" control is visible, so the model is still writing. */
  stop: boolean;
  /** Timestamp of the sample, in ms. */
  at: number;
}

export interface LiveDetectorState {
  /** Conversation text length when the watcher started. */
  baseline: number;
  /** Length seen in the previous sample. */
  length: number;
  /** Consecutive samples without growth. */
  stable: number;
  /** Something appeared after the baseline at some point. */
  grew: boolean;
}

export interface LiveDetectorOptions {
  /**
   * How many characters must have appeared before the text counts as an answer.
   * Small on purpose: "Yes." is a valid answer, and the page already told us it
   * stopped writing.
   */
  minChars?: number;
  /** Flat samples needed before "not growing" is believed. */
  stableTicks?: number;
}

export const DEFAULT_MIN_CHARS = 8;
export const DEFAULT_STABLE_TICKS = 2;

export function createDetector(baseline: number): LiveDetectorState {
  return {
    baseline: Math.max(0, Math.floor(baseline)),
    length: Math.max(0, Math.floor(baseline)),
    stable: 0,
    grew: false
  };
}

export interface DetectionStep {
  state: LiveDetectorState;
  phase: LivePhase;
  /** Characters added since the baseline, never negative. */
  characters: number;
}

export function advanceDetector(
  state: LiveDetectorState,
  sample: LiveSample,
  options: LiveDetectorOptions = {}
): DetectionStep {
  const minChars = options.minChars ?? DEFAULT_MIN_CHARS;
  const stableTicks = Math.max(1, options.stableTicks ?? DEFAULT_STABLE_TICKS);
  const length = Math.max(0, Math.floor(sample.length));

  const grew = state.grew || length > state.length;
  const stable = length > state.length ? 0 : state.stable + 1;
  const next: LiveDetectorState = { ...state, length, stable, grew };
  const characters = Math.max(0, length - state.baseline);

  const finished = grew
    && !sample.stop
    && stable >= stableTicks
    && characters >= minChars;

  const phase: LivePhase = finished ? 'ready' : grew ? 'streaming' : 'waiting';
  return { state: next, phase, characters };
}

/**
 * The page also reports the raw delta, which is what actually gets pasted. It
 * is trimmed here so a capture that only added whitespace yields nothing.
 */
export function clipTextFromSample(sample: { delta: string }): string {
  return sample.delta.trim();
}

/**
 * One capture, as the panel sees it. Lives in shared so the renderer can type
 * the IPC payload; the watcher that fills it in is in `src/main/live-clips.ts`.
 */
export interface LiveClip {
  id: string;
  tabId: string;
  tabLabel: string;
  state: LivePhase;
  /** First characters of the text, for the card while it is still streaming. */
  preview: string;
  /** The clip itself. Empty until the capture is ready. */
  text: string;
  characters: number;
  startedAt: number;
  updatedAt: number;
  /** Taken by hand or after a timeout instead of by the detector. */
  forced?: boolean;
  /** Why the capture ended early, if it did. */
  note?: string;
}
