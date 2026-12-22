# Changelog

## 2.0.0 — 2026-12-22

First stable release of the 2.0 line. It replaces 1.9.2 as **ALLAI-CHAT** with
the same bundle id (`com.allaichat.app`), profile
(`Application Support/ALLAI-CHAT`) and icon, so an update installs over 1.x and
keeps tabs, preferences and logins. The separate beta application
(`ALLAI-CHAT 2.0`, `com.allaichat.app.beta`) is retired.

The major additions of 2.0 since 1.9.2 — relay between services, snippets with
colours and a hover viewer, service badges in the menus, and the media services —
are listed in the 2.0.0-beta.2 and 2.0.0-beta.1 entries below.

This section lists the changes made after the second beta test round.

### Stable packaging

- `productName` is **ALLAI-CHAT**, `appId` is `com.allaichat.app`, and the app
  uses `build-resources/icon.png`; the beta icon and `--beta` build flag are no
  longer used for stable builds.
- The beta-only guard in `migrateLegacyData` is gone: the `allai-chat` →
  `ALLAI-CHAT` profile migration runs again as in 1.x.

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
- **The service board follows the tools in use.** *Add service* no longer offers
  Kimi and ChatGLM (existing tabs still resolve, load and keep their sessions)
  and now offers Suno, Seedance, Sora, Midjourney, Runway, Kling and ElevenLabs.
  The media generators open the same isolated profile as any chat service but
  start with the local history index off — their job list is not a conversation
  list — and the tab menu can switch indexing on for them. Suno still trips the
  session-replay problem described in the README; the ↗ button opens it in the
  browser.
- **History sync accepts every known provider.** The importer took its list of
  valid service ids from a hand-written copy, so a provider missing from that
  copy would be dropped when a history file arrived from another machine; it now
  reads the single provider table.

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
  services, off for custom URLs and for the built-in media generators**, and the
  tab context menu has *Index this service’s history* to switch it either way.
  Turning it off removes that tab's title-only rows — they carry no text, so
  nothing the user wrote is lost.
- **The login fingerprint compares the same cookie from both sources.** Electron
  normalizes a domain cookie with a leading dot (`.chatgpt.com`) while Safari's
  reader strips it (`chatgpt.com`), so for services that set `Domain=` the two
  fingerprints could never match and the exact session the service had just
  rejected was imported again. Domains are normalized before hashing (and before
  comparing Google cookies against a tab's jar).
- **Closing a tab cancels its pending work.** A Safari handoff watcher kept
  polling for up to ten minutes after the tab was gone and imported cookies into
  the wiped profile, and a capture scheduled two seconds earlier could re-add a
  history row right after the tab's rows were deleted. Both are cancelled on
  close, and a late capture checks that the tab still exists.
- **The queue panel counts the whole queue again.** After a run scoped to one
  service, the idle summary showed that run's remaining count (often 0) while the
  list below still had rows from other services; the idle summary now comes from
  the queue snapshot.
- **Find in page keeps the term when you switch services**, searches it in the
  new page, and no longer resurrects an old global-search term every time the bar
  is reopened. A failed history estimate says *could not count* instead of
  claiming the queue is empty, and a row that fails to open no longer stays a
  spinner forever.
- **The macOS updater survives a failed write.** A disk-full or unreadable temp
  folder during *Download and Install* produced an uncaught stream error (a crash
  dialog) or a silently truncated file; the failure is now reported as a normal
  update error.
- **Build metadata is not a prerelease.** `1.8.0+build.5` compared as older than
  `1.8.0`, and `1.8.0-beta.1+build.5` did not parse at all, which could hide a
  real update or offer a downgrade.
- **Local services on different ports keep separate history rows.**
  `canonicalHistoryUrl` dropped the port, so `localhost:3000` and `localhost:4000`
  shared an entry id and overwrote each other.
- **A window saved on a disconnected display opens where it can be seen.**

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

## 1.9.2 — 2026-11-27

### Added

- **Rename a service from the tab context menu.** Right-click a tab →
  **Rename…** opens the same inline editor as a double-click, so a label can be
  changed without remembering the shortcut. In the icon-only rail the sidebar
  expands first, and right-clicking another tab while one is being renamed keeps
  the unfinished label instead of dropping it.

### Fixed

- **Download links on AI services actually download.** Chromium ignores the
  HTML `download` attribute on cross-origin URLs, so clicking a “Download”
  button for a file on a CDN host turned the tab into a bare video player
  instead of saving anything (seen on seedance.ai: the tab navigated to
  `cdn.seedance.ai/…mp4`). `window.open` of the same CDN URL was not the
  service's own host either, so it was handed to the system browser — which is
  why the file only downloaded in Safari. Media-file navigations, redirects and
  popups are now turned into a real download in the tab's own session (cookies
  and referrer included), and the file appears in the downloads panel. Ordinary
  page navigations are untouched.

## 1.9.1 — 2026-11-27

### Fixed

- **A passkey prompt on Google's own page no longer hands the login to Safari.**
  Google asks for a passkey as a step-up check even when the app already holds a
  Google session. Opening Safari at the service abandoned that session and left
  the tab on Google's “Something went wrong … Try again or try another way”
  page, and the browser login could not be taken back. The prompt is now answered
  in the app — the tab keeps its Google session and a notice points at the
  password / 2FA path — and only a service without any Google session is taken
  to Safari. Apple and Microsoft passkey flows are unchanged.
- **Supabase-based services come back from the browser.** Their session cookie is
  `sb-<ref>-auth-token`, which the default `*session-token` rule never matched:
  the handoff waited out its 10-minute deadline and the tab never returned
  (reported on seedance.ai). `auth-token` is now recognised as a session name,
  while its `-code-verifier` sibling — written when the OAuth flow starts — is
  ignored.
- **A failed handoff no longer leaves a dead provider page.** After a timeout or
  a missing Full Disk Access grant the tab returns to the service instead of
  staying on the sign-in page, and the notice points at **Import cookies…**.
- **A stopped sign-in loop says why.** When a service keeps bouncing to its
  provider, the app shows a notice with the **Import cookies…** hint instead of
  silently doing nothing.
- **A Google sign-in is answered from the browser's live session, not only from
  the stored snapshot.** The vault is a snapshot of Safari's cookies; when the
  user signed out of Google in Safari, or cleared its cookies, the app still
  replayed the old snapshot, so the login never happened and the tab sat on
  Google's error page. The app now checks Safari first: a live session is copied
  into the tab (so a rotated `SID` is picked up), and a browser that is signed
  out hands the login over to Safari instead of being answered from the snapshot.
- **The stored Google session follows Safari.** A fresh login rotates Google's
  `SID`, which the old fingerprint check reported as “a different account” and
  then kept the outdated snapshot. The vault is now refreshed from the browser
  session that replaced it.
- **One login flow for every provider, site and start.** Sign-in is now a single
  state machine per tab (`in-tab` → `verifying` → `done`/`failed`, or `browser`
  → `verifying`), driven by the provider: Google is answered in the tab only
  while Safari holds the login, Apple/Microsoft/GitHub/Clerk and every
  popup-based login go to Safari. Duplicates are ignored while a flow runs, so
  the old 3-minute blind window is gone, and every transition is logged with a
  flow id.
- **A sign-in no longer replays the provider page for nothing.** The OAuth page
  was reloaded even when the tab already held exactly the same cookies, which
  produced Google's 400 on the second attempt. The reload now happens only when
  the login cookies actually changed.
- **Provider error pages are handled.** A 400/`error=` page or Google's “Error
  400”/“Something went wrong” screen now ends the flow with an explanation and
  returns the tab to the service, instead of leaving a dead page behind.
- **A taken-over session lands on the service, not on its sign-in URL.** After
  an import the tab opens the service origin (`https://host/`) when the stored
  URL was `/signin…`, so the login modal does not reappear over a valid session.
- **The result is verified.** After an import the service is checked once, with
  a single reload, and a session the service still rejects is reported instead
  of being presented as success.

## 1.9.0 — 2026-11-24

### Added

- **Sign in with cookies, for services that only accept passkeys.** Apple's
  **Sign in with iPhone** and other WebAuthn buttons cannot complete inside
  Electron, so the tab context menu now has **Import cookies…**:
  - on macOS a passkey button now hands itself off: if Safari already holds a
    session for the service it is taken over instantly, otherwise the app opens
    the service in Safari, watches Safari's cookie store for up to 10 minutes and
    takes the session over as soon as the login writes it, then returns the tab
    to the service (needs Full Disk Access for the app). The dialog also has
    **Open in Safari and wait** and **Take the session from Safari now**;
  - on every platform you can paste a Netscape `cookies.txt` export or a
    `Cookie:` header, or load the file with **Choose file…**.
  Only cookies belonging to the tab's own host are written; everything else in
  the file is ignored, and values are never logged or synced.

### Fixed

- **The Safari handoff now waits for a real session.** Device ids and Cloudflare
  cookies appear the moment the browser opens the page; they used to end the
  watch immediately, so the tab was reloaded still logged out and the session
  that arrived a minute later was missed. Only a session cookie ends the watch.
- **The app comes to the front when the browser session arrives**, so the user
  does not have to switch back from Safari by hand.
- **Passkey sign-in no longer hangs the page.** Electron cannot service
  WebAuthn authenticator requests (no platform authenticator is configured and
  there is no security-key or phone-QR UI), so a site that asks for one never
  got an answer. Apple's **Sign in with iPhone** was the visible case: the
  button spun on “Verifying…” forever and the Apple ID form became unusable.
  Passkey requests are now rejected immediately, so the page falls back to its
  normal sign-in, and a one-time notice explains that passkeys — including
  “Sign in with iPhone” — are not available in the app and that the password
  (plus the two-factor code on the phone) still works.


### Added — 2026-11-25 (browser handoff and permissions)

- **The browser handoff is no longer passkey-only.** When a tab, or the sign-in
  popup it opened, navigates itself to a sign-in provider (`accounts.google.com`,
  `login.microsoftonline.com`, `appleid.apple.com`, GitHub, Clerk, …), the app
  behaves exactly as it does for a blocked passkey: it takes the session Safari
  already holds for the service, or opens the service in Safari when there is
  none. **Continue with Google** now finishes instead of leaving a dead form in
  the tab.
- **Session cookies are matched per service.** `ProviderConfig.sessionCookiePattern`
  lets a service declare what "signed in" looks like — Google's `SID`/`__Secure-*PSID`
  family for Gemini, `sessionKey` for Claude — instead of assuming ChatGPT's
  `*session-token`. Without it the watch kept waiting until its 10-minute deadline.
- **Permissions are checked at startup**, not the first time a service needs
  them. A dialog lists every check with `Allowed` / `Missing` / `Not checked`, an
  alarm strip stays on screen while something is missing, and the dialog closes
  itself as soon as the grants land. `Full Disk Access` is the only required one;
  `Control Safari` is optional and is not requested at startup anymore (the Apple
  Event itself is what makes macOS show its Automation prompt, and the permission
  only closes the Safari tab afterwards).
- **The browser gives focus back.** After a successful import the app closes the
  Safari tab it opened and activates itself, so the user does not have to switch
  back by hand.
- **Deep sign-in entries.** The handoff opens ChatGPT's `/auth/login` (and
  `/auth/login_with?connection=apple` for a blocked passkey) instead of the
  service home page; a deep link is only used when it stays on the tab's host.

### Fixed — 2026-11-25

- **Endless bounce between a service and its sign-in provider.** The first version
  of the handoff re-imported and re-navigated on every auth navigation; on Gemini
  that produced 24 imports in 11 seconds, no browser window and no login. A
  per-tab guard now allows at most two attempts a minute and is only lifted when
  a normal page finishes loading.
- **Imported Safari cookies do work for Google.** Verified on Gemini: the tab
  loads `gemini.google.com` signed in after `imported 22` cookies. The earlier
  failure was the bounce above, not Google rejecting the session.
- **Packaged builds keep the guest preload.** Importing a shared module into
  `src/preload/webview.ts` made Rollup split a `chunks/ipc-*.cjs` file that a
  sandboxed preload cannot require from inside the asar — the preload failed to
  load and `window.allai` disappeared. The channel name is a literal again.

### Added — 2026-11-25 (shared Google session, per-tab handoff)

- **The shared Google session is filled by the browser handoff.** The vault was
  written only by the OAuth-popup paths, which the handoff replaced, so a login
  that finished in Safari left it empty and every next service had to go back to
  the browser. A successful import now stores Safari's whole Google cookie set
  (every `*.google.com` host, not three addresses) — a partial copy loses the
  account chooser.
- **Settings shows what is stored.** **Settings → Google sign-in** reports
  “Saved on this Mac — N Google cookies” or “No Google session saved yet”,
  **Apply to services** enables only when there is something to apply, and
  **Google accounts…** opens Google's own account chooser inside the app's
  profile, where further accounts can be added or switched.
- **A different account no longer replaces the stored one.** The vault keeps a
  short, non-reversible hash of the session cookie. When a handoff used another
  account, the stored login is kept and the app says so instead of silently
  changing which account every new tab receives.
- **Right-click a tab → Sign in via Safari (another account)…** finishes a single
  login in the browser, where another account can be chosen, skipping both the
  stored session and the session Safari already holds.

### Fixed — 2026-11-25 (later)

- **Grok was never recognised as signed in.** Its session lives in `sso` /
  `sso-rw`, not in anything named `session`, so the import wrote the cookies and
  then kept waiting until the deadline. `grok.com` now declares
  `sessionCookiePattern: '^sso(-rw)?$'` (verified on a real login).
- **One handoff no longer cancels another.** The watcher was a single global, so
  starting a login in another service silently stopped the one already waiting in
  the browser; that login then finished with nobody watching. Watchers are per
  tab now.
- **A tab that receives the shared session is reloaded.** Copying cookies into a
  page that had already rendered left it sitting on its signed-out state.
- **The handoff log names the cookies it sees** — `waiting: 4 new cookie(s), no
  session yet (sso, sso-rw)` — names only, never values. That is what made the
  Grok rule visible instead of guessed.
- **Full Disk Access is reported honestly.** A Safari that has not written a
  cookie store yet used to show `Missing` even with the grant in place; the app
  now checks the cookie *folder* (the same TCC access) and reports
  `Not checked` only when there is genuinely nothing to read.


## 1.8.1 — 2026-11-23

### Fixed

- **Sync no longer claims "Already up to date" while another device's file was
  skipped.** A file that is still uploading, not downloaded from the cloud yet,
  or damaged is now counted and named in **Settings → Sync & backup** instead of
  disappearing silently. The next pass retries it, and the status line keeps
  reporting it until it is read.

## 1.8.0 — 2026-11-20

### Added

- **Sync and export the local index.** **Settings → Sync & backup** writes one
  portable `allai-history-<device>.json` per computer into a folder your cloud
  client already syncs (iCloud Drive, Google Drive, OneDrive, Dropbox,
  Nextcloud, a network share) and merges the other devices' files. There is no
  OAuth, API key or backend: the cloud app moves the file. **Export…** and
  **Import…** work without enabling cloud sync.
- Sync is conflict-aware: a per-conversation tombstone stops a deleted chat from
  coming back, **Clear index** propagates to the other devices, and an entry
  captured after a deletion survives. Rows are attached to a local tab by
  service, label and host; ambiguous tabs are skipped instead of mixing
  accounts.
- **Settings, updates and releases in the macOS application menu.** `ALLAI-CHAT`
  now contains **Settings…** (`Cmd+,`), **Check for Updates…** and **Releases on
  GitHub**; Windows and Linux keep Settings in **View** and get the release
  links in **Help**.
- **macOS self-update for ad-hoc builds.** Squirrel.Mac refused to install
  updates without a Developer ID, so the fallback updater talks to the GitHub
  API directly, downloads the matching Intel/Apple Silicon zip, verifies its
  SHA-256 digest, replaces the `.app` after quitting and relaunches it. If the
  bundle is not writable (mounted DMG, App Translocation), it opens the release
  page instead. Background checks ask once per version; **Check for Updates…**
  is always available.
- **Broadcast starts a new chat in every service.** **Send a prompt to all
  services** now clicks each service's "New chat" control (or opens its known
  new-conversation address) before typing, so the prompt no longer lands in
  whichever conversation was open. **Start a new chat first** can be unticked to
  keep the old behaviour, and per-service results say whether a new chat was
  started.

### Changed

- Update status is reported in the app's toast area: downloading percentage,
  "update downloaded" and errors, on every platform.
- The macOS menu no longer duplicates **Settings…** in **View**.
- Provider configs gained a `newChatUrl`, used only as a fallback when the site's
  own "New chat" control cannot be found.

### Fixed

- **Sync folder selection is reversible.** The detected cloud folders are always
  shown; each account has its own label (for example two Google Drive accounts
  include their addresses), the active one is checked, and the folder button
  says **Change…** once a folder is set.
- **Dialog headers stay visible.** The title and the close button of Settings,
  Broadcast and the other modal windows are sticky, so scrolling the body never
  hides the ×.
- **Broadcast send is verified.** After the text is inserted, the app waits for
  an enabled send control, clicks it and reads the composer back. Sending makes
  each tab briefly visible/focused (some services ignore a background click —
  Gemini and DeepSeek were the reported cases), falls back to one native Return
  if the click did nothing, and reports "inserted — send button did not respond"
  instead of claiming success. The previous tab is restored afterwards.
- **Changing the sync folder works immediately.** The snapshot cache was tied to
  the data, not to the folder, so after switching folders (or deleting the JSON
  file) a sync could skip the write, fail with `ENOENT` on the new folder and
  leave no file at all. The cache is now per folder, the app checks that its own
  file still exists, and **Sync now** waits for an in-flight pass before running
  again.
- **Clear index** now records a sync-wide clear marker, so a cloud copy cannot
  restore what was just deleted.
- Closing a service tab records a local-only tombstone: its conversations do not
  return from the cloud, but the same service on another computer is untouched.

## 1.7.3 — 2026-10-30

### Fixed

- **Claude's full `/chats` list is harvested.** The list is a table in `main`
  (not `role=row`), so the main scroller was never touched and only the recent
  sidebar chats were indexed. The deep harvest now scrolls `main` when it holds
  a chat list (table anchors or `role=row`), collecting the virtualized rows.
  On the author's profile this found **38** chats instead of 30, including the
  oldest from April 2024.
- The Perplexity library path is unaffected; both use the same main-list
  scroll.

## 1.7.2 — 2026-10-30

### Fixed

- **Utility pages are no longer captured as conversations.** `/chats`,
  `/library`, `/projects`, `#subscribe`, sign-in screens and private-link/access
  walls are rejected by the capture path, and rows already stored from older
  builds are dropped when the index loads. On the author's profile this removed
  five junk rows (Claude `/chats` and `/projects`, Grok `/subscribe` and a
  private link, Perplexity `/library`).
- **“View all” buttons are followed, not only links.** Claude renders its
  “View all” control as a button that navigates to `/chats`; the hidden
  harvester now clicks it and reads the full list. Grok's “See all” opens a
  command menu without changing the URL, so it is left alone.
- **Capture reads `<main>`, not the whole page.** Grok's root wrapper has
  `group/sidebar-wrapper` in its class, and the old `[class*=sidebar]` filter
  hid the entire conversation. Reading the main element (with a 10 s timeout)
  captured the Grok chat as 6,629 characters instead of 92.
- Perplexity's `/library` row is also removed from existing indexes; the 586
  queued conversations are unaffected.

### Notes

- Grok's account currently exposes **one** accessible conversation in
  “See all” (plus an inaccessible private link), and Claude's `/chats` lists
  **30** unique chats — all 30 are already indexed. The large hidden backlog was
  specific to Perplexity (588 chats).

## 1.7.1 — 2026-10-30

### Fixed

- **Perplexity's full history is discovered.** The library (`View all`) renders
  its sessions as `div[role=row]` without links, so harvesting only saw the
  recent sidebar. The app now follows a “View all” link from a chat page, reads
  the row's `href`/title from the React props, scrolls the main list and adds
  every session to the unindexed queue. On the author's profile this found 588
  conversations instead of the 34 visible in the sidebar.
- Deep harvesting now scrolls the main content list (not only `nav`/`aside`),
  collects up to 3,000 links and allows 60 seconds for the pass.
- Titles from list rows are capped at 200 characters so a long prompt does not
  become an unwieldy queue row.

## 1.7.0 — 2026-10-30

### Added

- **Unindexed conversations panel.** `Cmd/Ctrl+Shift+U`, **View → Unindexed
  Conversations** or the **▤** button opens a right-hand panel listing every
  conversation that has a title but no captured text, grouped by service. It is
  resizable (240–460 px, remembered per machine) and turns into an overlay on
  narrow windows.
- Each row opens the chat in its tab; the row disappears as soon as the text is
  captured. A filter narrows long lists, **×** removes a row from the queue, and
  **Refresh list** re-reads the service sidebars for new titles.
- **Live progress in the panel** while indexing: conversations left, saved and
  failed, the current service and chat, a progress bar and **Stop**. The top-bar
  button carries the queue count.
- **Full manual runs.** A manual run now works through the whole local queue
  instead of the first 60 per service. 2,000 chats per service remains only as a
  runaway guard; **Stop** ends the run at any point.

### Changed

- The confirmation dialog says when the queue will be read to the end and that
  the estimate includes rows that are no longer visible in the chat list.
- Automatic top-ups remain small passes and never open the report.
- The report shows **left in queue**, **attempted** instead of “queued”, and a
  stopped run is labelled as such.

## 1.6.0 — 2026-10-28

### Added

- **Local history index.** Every conversation you open is captured after it
  renders and stored in `history/entries.jsonl` in the app's data folder, so
  global search finds chats that are no longer open. Captured text excludes the
  sidebar, and nothing leaves the machine.
- **Chat-list harvesting.** Conversation titles and links are read from each
  service's own sidebar with site-agnostic heuristics, so the whole history
  becomes searchable by title immediately, without opening every chat.
- **Background indexing.** An opt-in run inside a hidden, off-screen window
  fills the full text of older conversations. It is sequential, pauses 3–8
  seconds between chats, takes a longer break every twelve, and stops on
  `429`/`403`, a captcha or a "verify you are human" page. A bar at the bottom
  of the window shows the current conversation title, the count and a Stop
  button.
- **ChatGPT server-side history in global search.** When a ChatGPT tab is open,
  its own full-text conversation index is queried as well, so chats this app
  never opened show up with server-rendered snippets.
- **Settings → History search** with two switches, **Index now**, **Stop**,
  **Clear index** and a stored-size summary.
- **Confirmation with an estimate.** Starting a run first shows how many
  conversations were found per service and roughly how long it will take.
- **Manual runs cover every service.** `Index now` walks the loaded services in
  order, starting with the active tab and pausing 15–30 s between them; the
  confirmation also offers **Only <service>**. One report groups the failures by
  service.
- **Report after a run.** Saved, queued and failed counts; failed conversations
  are listed with a reason and a link, and opening one adds it to the index.
- **Automatic top-ups.** With background indexing on, a new (or re-added)
  service is checked two minutes after it is added, and each service is
  re-checked at most once every six hours. Only conversations without stored
  text are queued, at most fifteen per pass, at the same human pace.
- **History is dropped with its tab.** Closing a service deletes the
  conversations captured for it, matching the existing "closing a tab wipes its
  profile" behaviour, so a re-added service starts from its current list.

### Changed

- Global search now merges three sources — indexed history, live open pages and
  the ChatGPT service index — instead of scanning only the rendered tabs.
- Search results are grouped into sections and show the service, a snippet, a
  `title only` badge and when the chat was captured.
- The sidebar is stripped from captured conversations, so snippets start with
  the conversation instead of the chat list.
- Re-visiting a chat no longer appends an identical row: a capture is written
  only when the text or the title actually changed.
- The indexing bar shows a static, centred conversation title instead of a
  marquee, plus the position in a multi-service run (`3/7`).

### Fixed

- **Index now reads the local queue, not only the visible sidebar.** Older
  conversations and ChatGPT project chats are re-read even when they are no
  longer in the chat list, so the run can actually finish the index instead of
  reporting “nothing to do” while conversations without text remain.
- The estimate and the report count queued conversations. The report says how
  many are still left in the queue and no longer claims everything was saved
  when the run only covered the visible list. “Queued” became “attempted”.
- Automatic top-ups no longer open the report dialog; only a manual run does.
- A queued conversation that is already indexed under another URL variant is
  dropped, and several variants of the same chat are collapsed into one.
- Navigation labels such as “Skip to main content” are no longer stored as chat
  titles; a queued row with no other title falls back to the service name.
- The conversation identity now uses the last id segment in the URL, so two
  chats inside one ChatGPT project are no longer treated as the same chat when
  a page redirects.

### Notes

- Background indexing is off by default: a burst of automated page loads is what
  makes a service treat an app as a bot.
- `ALLAI_INDEX_MAX` and `ALLAI_INDEX_DELAY_MS` override the run size and pacing
  for local testing only.

## 1.5.0 — 2026-10-27

### Added

- **Resizable sidebar.** Drag the right edge of the sidebar between 140 and
  420 px; double-click the edge to reset it to 152 px. The width is remembered
  between launches. The control is hidden in the 64 px icon rail.
- **Interface size.** Settings → Interface size offers 13 (default), 14, 15 and
  16 px for the app shell (sidebar, toolbar, dialogs). Websites keep their own
  zoom level.
- **Send a prompt to all services.** `Cmd/Ctrl+Shift+Enter`, the ⇉ top-bar
  button, or View → Send Prompt to All Services… inserts the same prompt into
  every open service. Insert-only by default; an opt-in checkbox also presses
  send. Per-service results report failures instead of failing silently.
- **Chat-title search hits.** Results that exist only in a service's chat list
  are labelled `chat title`; clicking one opens that chat before highlighting
  the match.

### Fixed

- **Tabs reopened at the service root instead of the open conversation.** The
  current URL is now persisted on every navigation, including SPA route
  changes, and restored on launch. This is also why search used to miss chats
  after a restart.
- **Search missed phrases split across inline elements** (for example
  `Ctrl` + `+` + `Space` rendered as separate spans). Search now runs over the
  rendered text (`innerText`) and also scans shadow roots.
- **The search panel did not explain why a service had no matches.** It now
  lists the services that were scanned without a match and the number of
  characters scanned.
- **Le Chat renamed to Mistral Vibe.** Saved tabs are migrated automatically.
- **You.com removed from the add-service list.** Existing You.com tabs keep
  working; the provider config is retained for backward compatibility.

### Changed

- Search panel can grow taller (up to 82 vh) so all services fit without
  scrolling on a typical window.
- The two search controls in the top bar are now 36 × 36 px chips with an 8 px
  gap and an inline `all` label; previously they were bare 28 × 28 px icons.

Earlier releases: see [GitHub Releases](https://github.com/sotger/allai-chat/releases).
