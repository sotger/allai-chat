import { useState } from 'react';

import type { LiveClip } from '@shared/live-capture';
import type { Snippet } from '@shared/snippets';

import { useAppStore } from '../store';

function stateLabel(clip: LiveClip): string {
  if (clip.state === 'ready') {
    return `ready · ${clip.characters.toLocaleString()} characters`;
  }
  if (clip.state === 'streaming') {
    return `writing… ${clip.characters.toLocaleString()} characters so far`;
  }
  return 'waiting for the next answer';
}

/**
 * One live capture. The dot is the whole point of the card: it pulses while the
 * service is still writing and stops when the text is ready, so "can I use this
 * yet?" is answered by movement instead of by reading a label. `Take it now`
 * stays available because the detector is a heuristic and must never trap the
 * user behind it.
 */
function LiveCard({ clip }: { clip: LiveClip }) {
  const ready = clip.state === 'ready';

  return (
    <div className={`clip-card ${clip.state}`}>
      <div className="clip-card-head">
        <span className={`clip-dot ${clip.state}`} aria-hidden="true" />
        <span className="clip-source">{clip.tabLabel}</span>
        <button
          className="clip-card-dismiss"
          onClick={() => { void window.allai.dismissLiveClip(clip.id); }}
          title="Dismiss this capture"
          aria-label={`Dismiss the capture from ${clip.tabLabel}`}
        >
          {'\u00D7'}
        </button>
      </div>

      <div className="clip-state" role="status" aria-live="polite">{stateLabel(clip)}</div>
      {clip.preview && <div className="clip-preview">{clip.preview}</div>}
      {clip.note && <div className="clip-note">{clip.note}</div>}

      <div className="clip-actions">
        {ready ? (
          <>
            <button
              className="queue-action primary"
              onClick={() => { void window.allai.chooseClipTarget('live', clip.id); }}
            >
              Paste into…
            </button>
            <button
              className="queue-action"
              onClick={() => { void window.allai.saveLiveClip(clip.id); }}
            >
              Save
            </button>
          </>
        ) : (
          <button
            className="queue-action"
            onClick={() => { void window.allai.takeLiveClipNow(clip.id); }}
            title="Stop waiting and take whatever text is there"
          >
            Take it now
          </button>
        )}
      </div>
    </div>
  );
}

function SnippetRow({ snippet }: { snippet: Snippet }) {
  return (
    <div className="queue-row">
      <button
        className="queue-row-main"
        onClick={() => { void window.allai.chooseClipTarget('snippet', snippet.id); }}
        title={`${snippet.title}\n\n${snippet.text}`}
      >
        <span className="queue-row-dot" />
        <span className="queue-row-title">{snippet.title}</span>
      </button>
      <button
        className="queue-row-forget"
        onClick={() => { void window.allai.deleteSnippet(snippet.id); }}
        title="Delete this snippet"
        aria-label={`Delete ${snippet.title}`}
      >
        {'\u00D7'}
      </button>
    </div>
  );
}

/**
 * The clips view of the right panel: captures that are still running or waiting
 * to be pasted on top, saved snippets below. It is a view over main-process
 * state — nothing here is stored by the renderer except the filter.
 */
export function ClipsBody() {
  const live = useAppStore((state) => state.liveClips);
  const snippets = useAppStore((state) => state.snippets);
  const [filter, setFilter] = useState('');

  const capturing = live.filter((clip) => clip.state !== 'ready').length;
  const needle = filter.trim().toLowerCase();
  const visible = needle
    ? snippets.filter((snippet) => `${snippet.title} ${snippet.source ?? ''}`.toLowerCase().includes(needle))
    : snippets;

  return (
    <div className="clips-body">
      <div className="queue-summary">
        <span>{capturing > 0
          ? `${capturing} capturing`
          : `${live.length} clip${live.length === 1 ? '' : 's'}`}</span>
        <span>{snippets.length} saved</span>
      </div>

      {snippets.length > 0 && (
        <input
          className="queue-filter"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter snippets…"
          aria-label="Filter snippets"
        />
      )}

      <div className="queue-scroll">
        {live.length > 0 && (
          <section className="queue-group">
            <div className="queue-group-head clip-group-head">
              <span className="queue-group-label">Live</span>
              <span className="queue-group-count">{live.length}</span>
            </div>
            <div className="clips-cards">
              {live.map((clip) => <LiveCard key={clip.id} clip={clip} />)}
            </div>
          </section>
        )}

        {snippets.length === 0 && live.length === 0 && (
          <div className="queue-empty-state">
            <strong>No clips yet.</strong>
            <span>Select an answer in a page and right-click → <em>Save selection as snippet</em>.</span>
            <span className="muted">
              Or right-click → <em>Capture the next answer as a clip</em> and the text appears
              here when the model stops writing.
            </span>
          </div>
        )}

        {visible.map((snippet) => <SnippetRow key={snippet.id} snippet={snippet} />)}

        {snippets.length > 0 && visible.length === 0 && (
          <div className="queue-empty-state">
            <span>No snippets match “{filter.trim()}”.</span>
          </div>
        )}
      </div>

      <div className="queue-foot">
        <span>{snippets.length} saved</span>
        <span>Click a clip to paste it into a service</span>
      </div>
    </div>
  );
}
