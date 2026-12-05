# ALLAI-CHAT 2.0 — changelog

The 1.x changelog lives in `../CHANGELOG.md` and stays there. This file is for the
2.0 line only: it is kept separate so that `main` and the `2.0` branch never fight
over the top of the same file (see the branching section of the handoff).

## Unreleased — 2026-11-30

Changes made after the second beta test round.

### Added

- **Snippet colours.** Right-click a snippet → *Colour ▸* and pick one of eight
  muted colours, or *None*. The row gets a soft tint, a coloured dot and a tinted
  source sticker; the id is stored in `snippets/snippets.json` (`color`), and a
  colour a future version does not know is dropped on load instead of breaking
  the row.
- **Hover viewer.** Resting the pointer on a snippet opens a read-only card next
  to the cursor with the full text (scrollable and selectable), the title, the
  source sticker, the character count and the date. The card opens to the right
  of the cursor when there is room and flips to the left at the window edge, so
  the right-hand panel cannot clip it. Escape or leaving the row closes it.

### Removed

- **Live clips.** *Capture the next answer as a clip*, the pulsing live cards and
  the `Live` section of the right panel are gone (`src/shared/live-capture.ts`,
  `src/main/live-clips.ts` and their tests deleted). The state machine was hard
  to read and the detector only recognised the big chat services' *Stop
  generating* labels. Saving a selection as a snippet stays.

### Changed

- **Nothing is added to relayed text.** The `From <service>:` prefix and the
  `relayProvenance` preference are gone; the text arrives exactly as selected.
  Where it came from is shown as a small service label on the snippet row in the
  panel.
- **The receiving service comes forward.** After text is pasted into a service
  (from *Send selection to* or from a snippet) the app switches to that tab, so
  the result is visible instead of a silent background edit. *All services*
  leaves the active tab alone.
- **Saving a snippet shows it.** *Save selection as snippet* (and ＋ from the
  clipboard) opens the right panel on the Snippets view and pulses the new row
  for a moment.
- **The panel's second tab is now *Snippets*** (was *Clips*), `Cmd/Ctrl+Shift+L`
  unchanged; the stored panel choice migrates.
- **The source sticker is smaller and outlined.** The service label on a snippet
  row is a 9 px pill with a 1 px border instead of plain dim text, so it reads as
  metadata rather than a second line; with a snippet colour it takes that tint.
- **Insertion is verified.** `broadcastPrompt` reads the composer back after
  `insertText` and reports `confirmed` in `BroadcastResult`; a composer that
  cannot be read is reported as unconfirmed rather than as success.

### Fixed

- **A rejected browser session is no longer imported again.** When a service
  bounced to its sign-in page, the handoff re-imported the cookies the tab
  already had — the same Safari session — so *Sign in* and *Reset login info*
  both returned to *Your session expired*, and only a manual re-login in Safari
  helped. The handoff now fingerprints the session cookies (hashed; values are
  never logged) and, when Safari holds the login the service just rejected, or
  the one a reset just dropped, it opens the service's sign-in page and waits for
  a genuinely different session; a toast says what to do in Safari. For ChatGPT
  the cookies are also checked once against `/api/auth/session`, so a dead token
  is caught before the tab is bounced back to *Your session expired*; a probe
  that cannot answer (no network, a Cloudflare page) falls back to the old
  behaviour.
- **A non-chat custom service is no longer indexed as conversations.** MVSEP, a
  stem separator, showed its old separation jobs as "unread conversations" (18
  rows titled *Demo*), because the harvester cannot tell a job list from a chat
  list. `ServiceTab.historyEnabled` now defaults to **on for built-in chat
  services and off for custom URLs**, and the tab context menu has
  *Index this service’s history* to switch it either way. Turning it off removes
  that tab's title-only rows — they carry no text, so nothing the user wrote is
  lost.

## 2.0.0-beta.2 — 2026-11-27

Fixes and polish from the first round of testing.

### Fixed

- **The relay and snippet items no longer disappear inside a service's own
  editor.** Selecting text in ChatGPT's canvas / artifact frame and right-clicking
  gave a menu without *Send selection to* and *Save selection as snippet*,
  because those items were hidden whenever the page reported the selection as
  editable — which is exactly what a canvas document is. They now work on any
  selection, in any frame. When the click's frame reports no selected text (a
  sandboxed `iframe`), the menu asks the frames directly, the clicked one first,
  instead of silently dropping the items.

### Added

- **Service badges in the menus.** *Send selection to*, *Paste into* and the clip
  menus show the same coloured badge the sidebar uses, so two tabs of different
  services are told apart at a glance. A native menu cannot draw text, so the
  renderer draws the badges once at startup and hands them to the main process.
- **Right-click menu on a clip** (snippets and live captures):
  *Paste into ▸ · Rename… · Copy text · Append clipboard text · New clip from
  clipboard · Delete clip*. A live capture gets *Take it now* and *Dismiss clip*
  instead of rename/delete.
- **Rename a snippet** from that menu: an inline editor opens in the row, Enter
  saves, Escape cancels. `snippets/snippets.json` keeps the custom name.
- **New clip from the clipboard**: the ＋ button in the Clips toolbar, and
  *New clip from clipboard* in every clip menu.
- *Append clipboard text* extends an existing snippet instead of creating another
  one.

### Docs and tooling

- `scripts/generate-icon.mjs` now writes **both** icons when called without a
  flag (`icon.png` and `icon-beta.png`); `--beta` writes only the beta one. The
  PNGs are generated, not committed, so the release workflow had no way to
  produce the 2.0 icon and would have failed to package the branch.
- `scripts/reset-test-state.sh` accepts `ALLAI_APP_NAME` / `ALLAI_BUNDLE_ID`, so
  the beta's profile and TCC grant can be reset without touching 1.x.
- `docs/SIGNING.md` explains why betas are published as pre-releases and why
  `artifactName` must not follow `productName`.

## 2.0.0-beta.1 — 2026-11-27

First beta of the 2.0 line. Ships on top of 1.9.2 and is installed as a separate
application (`ALLAI-CHAT 2.0`, own bundle id, own profile, own icon), so 1.9.x
users are unaffected.

### Added

- **Send selection to another service.** Right-click a selected answer →
  *Send selection to ▸ <service>* or *All services*. The text is inserted into the
  target's message box through the same native `insertText` path the broadcast
  feature uses; it is not submitted. The current service is not offered, and the
  item is hidden inside editable fields.
- **Source provenance**, on by default: relayed and pasted text is prefixed with
  `From <service>:`. Toggle with *Include the source label* in the same context
  menu (preference `relayProvenance`).
- **Snippets.** *Save selection as snippet* stores text in a new **Clips** view of
  the right panel: title from the first line, source, timestamps. Click to paste
  into a service, `×` to delete. Stored in `snippets/snippets.json`, written
  atomically, capped at 500 clips / 200 000 characters.
- **Live clips.** *Capture the next answer as a clip* watches a tab and takes the
  text when the model stops writing. Three states (`waiting`, `streaming`,
  `ready`), shown as a card with a pulsing dot that **stops** when the clip is
  ready to paste. `Take it now` always available; 5-minute cap, 6 clips at once,
  one capture per tab.
- **Clips tab in the right panel** (`Cmd/Ctrl+Shift+L`), next to the unindexed
  queue. The panel remembers which view you used
  (`localStorage['allai.panel-tab']`).

### Changed

- The right-hand panel is now a tabbed container (`Unindexed` | `Clips`) instead
  of a single view. Width, resizing and the narrow-window overlay are unchanged.
- About panel and the macOS activation AppleScript follow the application name,
  so both build lines identify themselves correctly.

### Beta packaging

- `productName` is `ALLAI-CHAT 2.0`, appId `com.allaichat.app.beta`, so the beta
  installs beside 1.9.2 with its own profile and its own Full Disk Access grant.
- New icon: `build-resources/icon-beta.png`, generated by
  `scripts/generate-icon.mjs --beta` (violet palette + white "2" badge).
- `artifactName` stays `ALLAI-CHAT-<version>-<arch>.<ext>` on purpose: the macOS
  self-updater looks for that pattern, so a future stable 2.0 can still update
  itself.

### Tests

208 passing (178 in 1.9.2 + 30 new): `src/shared/snippets.test.ts` (17) and
`src/shared/live-capture.test.ts` (13). `npm run typecheck` and `npm run build`
are clean.

### Verified on a throwaway profile (CDP, 2026-11-27)

- app boots as 2.0.0-beta.1, right panel shows both tabs;
- snippet created through IPC appears in the Clips view with its title;
- live capture against a local page that streams a known answer:
  `waiting → waiting → streaming (28, 52, 79, 82) → ready (82)`, text pasted;
- a second capture on the same tab is refused: toast "Already capturing …";
- insertion into a real `<textarea>` composer produced
  `From FakeChat:\n\nrelayed answer text`, caret at the end, nothing submitted.

### Not verified

- relay/snippet paste from the native menu against a **real** service composer
  (the menu cannot be clicked headlessly; the insertion path itself is the one
  verified above);
- the live-capture detector on real ChatGPT/Claude/Gemini pages — it is tuned to
  their "Stop generating" labels, but only a local stand-in was exercised;
- starting a capture mid-answer truncates the clip to what appeared after the
  start (by design; see `CLIPS-2.0.md`).
