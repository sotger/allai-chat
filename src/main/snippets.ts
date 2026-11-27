import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { v4 as uuid } from 'uuid';

import {
  MAX_SNIPPETS,
  createSnippet,
  normalizeSnippets,
  type Snippet
} from '@shared/snippets';

/**
 * Clips on disk. One small JSON file in userData, written atomically (temp file
 * + rename) for the same reason the cloud sync does it: a crash mid-write must
 * not leave a half-written file that the next launch cannot parse.
 *
 * Clips are local-only by design; they are not merged into `allai-history`
 * snapshots, so a 1.x device stays compatible with a 2.x sync folder.
 */
export class SnippetStore {
  private snippets: Snippet[] = [];
  private loaded = false;
  private onChange: ((snippets: Snippet[]) => void) | undefined;

  private filePath(): string {
    return path.join(app.getPath('userData'), 'snippets', 'snippets.json');
  }

  setOnChange(listener: (snippets: Snippet[]) => void): void {
    this.onChange = listener;
  }

  load(): Snippet[] {
    if (this.loaded) return this.snippets;
    this.loaded = true;
    try {
      const raw = JSON.parse(fs.readFileSync(this.filePath(), 'utf-8')) as unknown;
      this.snippets = normalizeSnippets(raw);
    } catch {
      // First launch, or an unreadable file: start empty rather than crash.
      this.snippets = [];
    }
    return this.snippets;
  }

  list(): Snippet[] {
    return this.load().slice();
  }

  get(id: string): Snippet | undefined {
    return this.load().find((snippet) => snippet.id === id);
  }

  add(text: string, source?: string): Snippet | undefined {
    this.load();
    // Newest first is the storage order, so the panel needs no sorting.
    const snippet = createSnippet({ id: uuid(), text, source });
    if (!snippet) return undefined;
    this.snippets = [snippet, ...this.snippets].slice(0, MAX_SNIPPETS);
    this.persist();
    return snippet;
  }

  remove(id: string): boolean {
    this.load();
    const next = this.snippets.filter((snippet) => snippet.id !== id);
    if (next.length === this.snippets.length) return false;
    this.snippets = next;
    this.persist();
    return true;
  }

  private persist(): void {
    const file = this.filePath();
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const temp = `${file}.tmp`;
      fs.writeFileSync(temp, JSON.stringify(this.snippets, null, 2), 'utf-8');
      fs.renameSync(temp, file);
    } catch { /* non-fatal: the in-memory list still works this session */ }
    // Copy: subscribers must not be able to mutate the store's array.
    this.onChange?.(this.snippets.slice());
  }
}
