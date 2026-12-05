import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import type { Snippet } from '@shared/snippets';

import { useAppStore } from '../store';

/** How long the pointer has to rest on a row before the viewer opens. */
const PEEK_DELAY_MS = 260;
/**
 * A short grace period after leaving a row, so the pointer can travel from the
 * row into the viewer (to scroll a long snippet) without it vanishing.
 */
const PEEK_HIDE_MS = 140;
/** Gap between the cursor and the viewer. */
const PEEK_GAP = 18;

/**
 * One saved snippet. The row is a single click target: "where should this go?"
 * is the only action it exists for. The service the text came from is shown as
 * a small label on the row — nothing is added to the text itself, so the model
 * receiving it sees exactly what the user selected.
 *
 * Resting the pointer on a row opens a read-only viewer next to the cursor:
 * the row only has room for one line, and the panel is too narrow for the rest.
 */
function SnippetRow({
  snippet,
  renaming,
  draft,
  onDraft,
  onCommit,
  onCancel,
  onPeekStart,
  onPeekEnd
}: {
  snippet: Snippet;
  renaming: boolean;
  draft: string;
  onDraft: (value: string) => void;
  onCommit: () => void;
  onCancel: () => void;
  onPeekStart: (snippet: Snippet, x: number, y: number) => void;
  onPeekEnd: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const highlight = useAppStore((state) => state.highlightSnippet === snippet.id);

  useEffect(() => {
    if (renaming) inputRef.current?.select();
  }, [renaming]);

  // A snippet that was just saved pulses once so it can be found in a long list.
  useEffect(() => {
    if (highlight) rowRef.current?.scrollIntoView({ block: 'nearest' });
  }, [highlight]);

  if (renaming) {
    return (
      <div className="queue-row clip-row-renaming" ref={rowRef}>
        <input
          ref={inputRef}
          className="clip-rename-input"
          value={draft}
          autoFocus
          onChange={(event) => onDraft(event.target.value)}
          onBlur={onCommit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onCommit();
            } else if (event.key === 'Escape') {
              event.preventDefault();
              onCancel();
            }
          }}
          aria-label={`Rename ${snippet.title}`}
        />
      </div>
    );
  }

  return (
    <div
      ref={rowRef}
      className={`queue-row snippet-row ${highlight ? 'snippet-flash' : ''}`}
      data-color={snippet.color}
      onMouseEnter={(event) => onPeekStart(snippet, event.clientX, event.clientY)}
      onMouseLeave={onPeekEnd}
      onContextMenu={(event) => {
        event.preventDefault();
        onPeekEnd();
        void window.allai.showClipMenu(snippet.id);
      }}
    >
      <button
        className="queue-row-main"
        onClick={() => { void window.allai.chooseClipTarget(snippet.id); }}
        onFocus={onPeekEnd}
      >
        <span className="queue-row-dot" />
        <span className="queue-row-title">{snippet.title}</span>
        {snippet.source && <span className="snippet-source">{snippet.source}</span>}
      </button>
      <button
        className="queue-row-forget"
        onClick={() => {
          onPeekEnd();
          void window.allai.deleteSnippet(snippet.id);
        }}
        title="Delete this snippet"
        aria-label={`Delete ${snippet.title}`}
      >
        {'\u00D7'}
      </button>
    </div>
  );
}

interface Peek {
  id: string;
  x: number;
  y: number;
}

/**
 * The hover viewer. It is a portal so the panel's scroll container cannot clip
 * it, and it is placed next to the cursor: to the right when there is room,
 * flipped to the left when the window edge is closer (the snippets panel lives
 * on the right edge, so that is the usual case). Never outside the window.
 */
function SnippetPeek({
  snippet,
  x,
  y,
  onEnter,
  onLeave
}: {
  snippet: Snippet;
  x: number;
  y: number;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x + PEEK_GAP, top: y - 10 });

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const width = node.offsetWidth;
    const height = node.offsetHeight;
    const margin = 10;
    let left = x + PEEK_GAP;
    if (left + width > window.innerWidth - margin) left = x - width - PEEK_GAP;
    left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));
    const top = Math.max(margin, Math.min(y - 10, window.innerHeight - height - margin));
    setPos({ left, top });
  }, [x, y, snippet.id, snippet.text.length]);

  return createPortal(
    <div
      ref={ref}
      className="snippet-peek"
      data-color={snippet.color}
      style={pos}
      role="tooltip"
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      <div className="snippet-peek-head">
        <span className="snippet-peek-title">{snippet.title}</span>
        {snippet.source && <span className="snippet-source">{snippet.source}</span>}
      </div>
      <div className="snippet-peek-text">{snippet.text}</div>
      <div className="snippet-peek-foot">
        <span>{snippet.text.length.toLocaleString()} characters</span>
        <span>{new Date(snippet.createdAt).toLocaleDateString()}</span>
      </div>
    </div>,
    document.body
  );
}

/**
 * The snippets view of the right panel: saved text the user can paste into any
 * open service. It is a view over main-process state — the renderer owns only
 * the filter, the rename draft, the hover viewer and the "just saved" highlight.
 */
export function SnippetsBody() {
  const snippets = useAppStore((state) => state.snippets);
  const renameId = useAppStore((state) => state.clipRename);
  const setClipRename = useAppStore((state) => state.setClipRename);
  const renameSnippet = useAppStore((state) => state.renameSnippet);
  const addClipFromClipboard = useAppStore((state) => state.addClipFromClipboard);

  const [filter, setFilter] = useState('');
  const [draft, setDraft] = useState('');
  const [peek, setPeek] = useState<Peek | null>(null);
  const showTimer = useRef<number | undefined>(undefined);
  const hideTimer = useRef<number | undefined>(undefined);

  // Seed the editor with the current title when the menu asks for a rename.
  useEffect(() => {
    if (!renameId) return;
    const target = useAppStore.getState().snippets.find((snippet) => snippet.id === renameId);
    setDraft(target?.title ?? '');
  }, [renameId]);

  const cancelShow = (): void => {
    if (showTimer.current !== undefined) {
      window.clearTimeout(showTimer.current);
      showTimer.current = undefined;
    }
  };
  const cancelHide = (): void => {
    if (hideTimer.current !== undefined) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = undefined;
    }
  };

  useEffect(() => () => { cancelShow(); cancelHide(); }, []);

  // A rename, a new filter or a scrolled list changes what is under the row
  // that opened the viewer: close it rather than show a stale position.
  useEffect(() => {
    cancelShow();
    cancelHide();
    setPeek(null);
  }, [renameId, filter]);

  useEffect(() => {
    if (!peek) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setPeek(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [peek]);

  const startPeek = (snippet: Snippet, x: number, y: number): void => {
    if (snippet.id === renameId) return;
    cancelHide();
    cancelShow();
    showTimer.current = window.setTimeout(() => setPeek({ id: snippet.id, x, y }), PEEK_DELAY_MS);
  };

  const endPeek = (): void => {
    cancelShow();
    cancelHide();
    hideTimer.current = window.setTimeout(() => setPeek(null), PEEK_HIDE_MS);
  };

  const keepPeek = (): void => {
    cancelHide();
  };

  const needle = filter.trim().toLowerCase();
  const visible = needle
    ? snippets.filter((snippet) => `${snippet.title} ${snippet.source ?? ''}`.toLowerCase().includes(needle))
    : snippets;
  const fromServices = snippets.filter((snippet) => Boolean(snippet.source)).length;
  const peekSnippet = peek ? snippets.find((snippet) => snippet.id === peek.id) : undefined;

  const commitRename = (): void => {
    if (!renameId) return;
    const title = draft.trim();
    if (!title) {
      setClipRename(undefined);
      return;
    }
    void renameSnippet(renameId, title);
  };

  return (
    <div className="clips-body">
      <div className="queue-summary">
        <span>{snippets.length} saved</span>
        <span>{fromServices} from services</span>
      </div>

      <div className="clips-tools">
        {snippets.length > 0 && (
          <input
            className="queue-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter snippets…"
            aria-label="Filter snippets"
          />
        )}
        <button
          className="clips-tool"
          onClick={() => { void addClipFromClipboard(); }}
          title="New snippet from the clipboard text"
          aria-label="New snippet from the clipboard"
        >
          {'\uFF0B'}
        </button>
      </div>

      <div className="queue-scroll" onScroll={() => setPeek(null)}>
        {snippets.length === 0 && (
          <div className="queue-empty-state">
            <strong>No snippets yet.</strong>
            <span>Select an answer in a page and right-click → <em>Save selection as snippet</em>.</span>
            <span className="muted">
              Or press ＋ to save whatever is on the clipboard. A snippet can be pasted into
              any open service from its menu.
            </span>
          </div>
        )}

        {visible.map((snippet) => (
          <SnippetRow
            key={snippet.id}
            snippet={snippet}
            renaming={snippet.id === renameId}
            draft={draft}
            onDraft={setDraft}
            onCommit={commitRename}
            onCancel={() => setClipRename(undefined)}
            onPeekStart={startPeek}
            onPeekEnd={endPeek}
          />
        ))}

        {snippets.length > 0 && visible.length === 0 && (
          <div className="queue-empty-state">
            <span>No snippets match “{filter.trim()}”.</span>
          </div>
        )}
      </div>

      <div className="queue-foot">
        <span>{snippets.length} saved</span>
        <span>Hover to preview · right-click for more</span>
      </div>

      {peek && peekSnippet && (
        <SnippetPeek
          snippet={peekSnippet}
          x={peek.x}
          y={peek.y}
          onEnter={keepPeek}
          onLeave={endPeek}
        />
      )}
    </div>
  );
}
