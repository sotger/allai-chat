import { describe, expect, it } from 'vitest';

import { advanceDetector, clipTextFromSample, createDetector, type LiveSample } from './live-capture';

function sample(length: number, options: { stop?: boolean; delta?: string } = {}): LiveSample {
  return {
    length,
    delta: options.delta ?? 'x'.repeat(Math.max(0, length)),
    stop: options.stop ?? false,
    at: 0
  };
}

/** Feeds a list of samples through the detector and returns the phases. */
function run(samples: LiveSample[], options?: Parameters<typeof advanceDetector>[2]) {
  let state = createDetector(0);
  const phases: string[] = [];
  for (const item of samples) {
    const step = advanceDetector(state, item, options);
    state = step.state;
    phases.push(step.phase);
  }
  return { phases, state };
}

describe('live capture detector', () => {
  it('waits while nothing has been added to the page', () => {
    const { phases } = run([sample(0), sample(0), sample(0)]);
    expect(phases).toEqual(['waiting', 'waiting', 'waiting']);
  });

  it('is streaming while the answer is still growing', () => {
    const { phases } = run([sample(120), sample(260), sample(480)]);
    expect(phases).toEqual(['streaming', 'streaming', 'streaming']);
  });

  it('becomes ready only after the page stops writing and the text settles', () => {
    const { phases } = run([
      sample(200, { stop: true }),
      sample(400, { stop: true }),
      sample(400, { stop: true }),
      sample(400),
      sample(400)
    ], { stableTicks: 2, minChars: 8 });
    // Ready on the fourth sample: samples 3 and 4 are flat, and the "stop"
    // control is gone by then. The fifth sample stays ready.
    expect(phases).toEqual(['streaming', 'streaming', 'streaming', 'ready', 'ready']);
  });

  it('never finishes while a "stop generating" control is still visible', () => {
    const { phases } = run([
      sample(400, { stop: true }),
      sample(400, { stop: true }),
      sample(400, { stop: true }),
      sample(400, { stop: true })
    ], { stableTicks: 2, minChars: 8 });
    expect(phases).toEqual(['streaming', 'streaming', 'streaming', 'streaming']);
    expect(phases).not.toContain('ready');
  });

  it('resets the flat counter when the answer keeps arriving', () => {
    const { phases } = run([
      sample(100),
      sample(100),
      sample(100),
      sample(900),
      sample(900),
      sample(900),
      sample(900)
    ], { stableTicks: 3, minChars: 8 });
    // Three flat samples would have been enough, but growth restarts the count,
    // so it needs three more after the jump: samples 5, 6 and 7.
    expect(phases.slice(0, 4)).toEqual(['streaming', 'streaming', 'streaming', 'streaming']);
    expect(phases[6]).toBe('ready');
  });

  it('ignores a page that only re-rendered a few characters', () => {
    const { phases } = run([
      sample(3, { delta: '...' }),
      sample(3, { delta: '...' }),
      sample(3, { delta: '...' })
    ], { stableTicks: 2, minChars: 40 });
    expect(phases).toEqual(['streaming', 'streaming', 'streaming']);
  });

  it('reports characters added since the baseline, never negative', () => {
    let state = createDetector(1000);
    const first = advanceDetector(state, sample(1200));
    state = first.state;
    expect(first.characters).toBe(200);
    const shrunk = advanceDetector(state, sample(900));
    expect(shrunk.characters).toBe(0);
    expect(shrunk.phase).toBe('streaming');
  });

  it('keeps the baseline from construction', () => {
    const state = createDetector(500);
    expect(state.baseline).toBe(500);
    expect(state.length).toBe(500);
    expect(state.grew).toBe(false);
  });
});

describe('clipTextFromSample', () => {
  it('trims the delta', () => {
    expect(clipTextFromSample({ delta: '\n  answer  \n' })).toBe('answer');
  });
});
