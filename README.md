# ALLAI-CHAT

[![CI](https://github.com/sotger/allai-chat/actions/workflows/ci.yml/badge.svg)](https://github.com/sotger/allai-chat/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/sotger/allai-chat)](https://github.com/sotger/allai-chat/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**All your AI chats in one desktop app.** ALLAI-CHAT is a small Electron browser
for ChatGPT, Claude, Gemini, Copilot, Perplexity, DeepSeek, Grok and other AI
services. Each service lives in a vertical tab with its own isolated profile, so
you can stay signed in to several accounts without mixing cookies.

You do not need API keys, and nothing is proxied through a third-party server:
the app simply loads the real AI websites, like a dedicated browser with
profiles.

It also keeps a private, local index of the conversations you have already
visited, so global search finds closed chats, and a right-hand panel shows what
is still waiting to be read.

## Screenshots

![ALLAI-CHAT main window](docs/screenshots/main.png)

![Adding a service: eleven chat assistants and seven media generators; Kimi and ChatGLM are gone from the board](docs/screenshots/add-service.png)

![A media generator (Seedance) in its own isolated tab — media services are first-class tabs, with the history index off by default](docs/screenshots/seedance.jpg)

![Settings: appearance, interface size, history search and sync](docs/screenshots/settings.png)

![Settings: shared Google sign-in and downloads](docs/screenshots/settings-google.png)

![Downloads panel](docs/screenshots/downloads.png)

![Searching all services](docs/screenshots/global-search.png)

![Unindexed conversations panel with live indexing progress](docs/screenshots/unindexed.png)

![Sending one prompt to every service](docs/screenshots/broadcast.png)

## Features

- **Vertical tabs** — one tab per AI service, drag to reorder, double-click (or
  right-click → **Rename…**) to rename, switch instantly with the sidebar or
  `Cmd/Ctrl+1…9`. The sidebar is
  compact by default, can be dragged wider with the mouse (140–420 px,
  double-click the edge to reset) and collapses to a 64 px icon rail with one
  click.
- **Isolated sessions** — every tab runs in its own Electron partition with its
  own cookies and storage. Add the same service twice to use two accounts.
- **Chat assistants and media generators** — Suno, Seedance, Sora, Midjourney,
  Runway, Kling and ElevenLabs live in the same vertical tabs and isolated
  profiles as the chat services, and can be opened twice for two accounts. They
  start with the local history index off, because a song or render list is not a
  conversation list; the tab menu can switch indexing on for them. Kimi and
  ChatGLM were retired from the board — tabs saved by an older build still open
  and keep their sessions.
- **Snippets and relay** — select text in any service, right-click, and choose
  **Save selection as snippet** or **Send selection to ▸**. Relay pastes the text
  into another tab's composer exactly as selected (no prefix, nothing is sent
  until you press Enter), verifies the insert and brings the receiving tab
  forward. Saved text lives in the right-hand **Snippets** panel
  (`Cmd/Ctrl+Shift+L`): eight colours via right-click → **Colour ▸**, rename,
  copy, append, delete, and a read-only hover viewer with the full text. Snippets
  are stored locally in `snippets/snippets.json` and stay out of the cloud
  history sync.
- **Google and Microsoft sign-in work** — sign-in popups are real browser
  popups that share the tab's session, so OAuth callbacks and `window.opener`
  messaging work. Grok, Claude and Clerk-based services return to the app
  correctly after login.
- **Browser sign-in when the site cannot finish it** — Electron cannot complete
  WebAuthn, and some services bounce the tab to a sign-in provider that refuses
  to run there. Every sign-in now runs through one decision tree: a Google login
  is answered inside the tab while Safari itself holds the session, Apple,
  Microsoft, GitHub, Clerk and popup-based logins go to Safari, and a Google
  sign-in is also sent to Safari when the browser is signed out of Google — a
  stored snapshot never outlives the browser login it came from. The app then
  watches Safari's cookie store until a *session* cookie appears (device ids and
  cache cookies do not count; Supabase services use `sb-…-auth-token`), takes the
  session over, closes the browser tab it opened and pulls the app to the front.
  After an import the service is checked once, and a provider error page
  (`400`, `error=`, “Something went wrong”) returns the tab to the service with
  an explanation instead of leaving a dead page. Every attempt is logged with a
  flow id in `browser-sign-in.log`. Needs **Full Disk Access**; the optional
  **Control Safari** permission lets the app press the login button there too.
  **Right-click a tab → Import cookies…** does the same manually, or on any
  platform: paste a Netscape `cookies.txt` or a `Cookie:` header. Only cookies
  for that tab's own service are written.
- **One Google sign-in for all services** — the Google session is read from
  Safari when a sign-in starts and kept in the app's own profile, so the next
  service signs in without another trip to Safari. Because it is read live,
  signing out of Google in Safari (or clearing its cookies) makes the next
  sign-in go back to the browser instead of replaying an old snapshot, and a
  fresh login refreshes the stored copy. It is one Google login, like one
  browser profile: open **Settings → Google sign-in → Google accounts…** to add
  a second or third account there and Google will offer its account chooser; a
  login made with another account in Safari becomes the shared one, exactly like
  a browser profile switching accounts. Every service still keeps its own
  cookies. Can be disabled in **Settings → Google sign-in**.
- **Downloads** — files go to `~/Downloads` by default, or to a folder chosen in
  **Settings → Downloads**. A browser-style download button in the top bar shows
  progress, lets you cancel a transfer, open the file or reveal it in Finder /
  Explorer.
- **System light and dark themes** — the window follows the OS by default; you
  can force light or dark in **Settings → Appearance**. Websites receive the
  same `prefers-color-scheme` value. Interface text can be raised from 13 px to
  16 px in **Settings → Interface size**; websites keep their own zoom level.
- **Tabs stay loaded** — no reload when switching; audio from inactive tabs is
  muted automatically.
- **Search across services, including closed chats** — `Cmd/Ctrl+Shift+F` looks
  in three places: a local index of conversations you have already opened, the
  text that is rendered in the tabs right now, and — for ChatGPT — ChatGPT's own
  server-side history. Hits show the service, a snippet and when the chat was
  captured; clicking one switches to the tab and opens that conversation.
- **Optional background indexing** — **Settings → History search** can fill the
  local index with older conversations. It runs in a hidden window, one chat at
  a time, 3–8 seconds apart, and stops on a rate limit or a captcha. Off by
  default because services may treat fast automated reading as a bot. A thin bar
  at the bottom shows the service, the chat being read, the count and a **Stop**
  button; a manual run ends with one report (saved, attempted, failed and what
  is left in the queue).
- **Unindexed conversations panel** — `Cmd/Ctrl+Shift+U` opens a right-hand
  panel with every conversation the app knows about but has not read yet,
  grouped by service. Click a row to open it; once the text is captured the row
  disappears. The same panel shows live progress while indexing (left, saved,
  failed, current chat) and can **Refresh list** or start **Index queue**.
- **Sync and backup the index** — **Settings → Sync & backup** writes a portable
  JSON copy of the local index into a folder your cloud client already syncs
  (iCloud Drive, Google Drive, OneDrive, Dropbox, Nextcloud, a network share).
  Each computer keeps its own file and merges the others; there is no cloud
  account, OAuth or API key. **Export…** produces one file you can move anywhere,
  and **Import…** merges one back.
- **Send a prompt to all services** — `Cmd/Ctrl+Shift+Enter` opens a small
  composer that starts a fresh conversation in every open service, then inserts
  the same prompt into each one. Untick **Start a new chat first** to append to
  the open conversation instead. It inserts only by default; tick **Also press
  send** to submit without reviewing each tab. Per-service results show what
  worked.
- **Browser basics** — back / forward / reload, find in page, zoom, downloads,
  native context menu with Cut / Copy / Paste, camera and microphone support.
- **Persistent workspace** — tabs, order, active tab, labels and window size are
  restored on the next launch.
- **No telemetry** — no analytics, no accounts and no backend. Cloud sync is an
  optional file in a folder you choose; the app itself never uploads anything.
  It only talks to the services you open and checks GitHub Releases for updates.

Included services: ChatGPT, Claude, Gemini, Copilot, Perplexity, DeepSeek, Grok,
HuggingChat, Mistral Vibe, Phind, Poe, Suno, Seedance, Sora, Midjourney, Runway,
Kling, ElevenLabs, plus any custom URL. Chat assistants feed the local history
index; the media generators are left out of it by default, because their job
lists are not conversations.

## Fixed in 2.0

The full list with dates lives in [`docs/CHANGELOG-2.0.md`](docs/CHANGELOG-2.0.md).
The user-visible fixes in the current 2.0 build:

- **A rejected browser session is not imported again.** Safari and Electron spell
  a cookie domain differently (`.chatgpt.com` vs `chatgpt.com`), so the
  fingerprint of the login the service had just refused never matched and the
  same dead session was handed back forever. Domains are normalised before
  comparing and hashing; ChatGPT is also asked once via `/api/auth/session`.
- **A closed tab stops working in the background.** Its pending capture and its
  Safari sign-in watcher are cancelled on close, so a deleted tab can no longer
  re-appear as a history row or write cookies into the profile that was just
  wiped.
- **The queue panel counts the whole queue.** After a run scoped to one service,
  the idle summary used that run's remaining count (often 0) while the list still
  had rows from other services; a row that fails to open no longer stays a
  spinner forever.
- **Find in page keeps the term when you switch services** and searches it in the
  new tab; a failed history estimate says *could not count* instead of claiming
  nothing is waiting.
- **The macOS updater survives a failed write** (disk full, unreadable temp
  folder) and reports it, instead of crashing the main process or installing a
  silently truncated file.
- **Build metadata is not a prerelease**: `1.8.0+build.5` no longer compares as
  older than `1.8.0`, and `1.8.0-beta.1+build.5` parses, so a real update is not
  hidden.
- **Local services on different ports keep separate history rows**
  (`localhost:3000` and `localhost:4000` used to share one entry id).
- **A window saved on a disconnected display reopens where it can be seen**, and
  the 1.x → *ALLAI-CHAT* data-folder migration no longer runs inside the 2.0
  profile.

## Install

Prebuilt installers are published on the
[Releases](https://github.com/sotger/allai-chat/releases/latest) page. Builds are
currently unsigned (ad-hoc signed on macOS), so the OS may show a warning on
first launch. Windows, Linux AppImage and macOS builds can update themselves; a
Developer ID is still needed to remove the macOS Gatekeeper warning (see
[docs/SIGNING.md](docs/SIGNING.md)).

### macOS (Apple Silicon and Intel)

1. Download the build that matches your Mac:
   - Apple Silicon (M1–M4): `ALLAI-CHAT-<version>-arm64.dmg`
   - Intel: `ALLAI-CHAT-<version>-x64.dmg`
2. Open the `.dmg` and drag **ALLAI-CHAT** into **Applications**.
3. The build is not notarized by Apple. On first launch either right-click the
   app → **Open**, or clear the quarantine flag once:

   ```bash
   xattr -dr com.apple.quarantine "/Applications/ALLAI-CHAT.app"
   open "/Applications/ALLAI-CHAT.app"
   ```

Requires macOS 13 (Ventura) or newer (Electron 44 / Chromium 152).

### Windows 10 / 11

1. Download `ALLAI-CHAT-<version>-x64.exe`.
2. Run the installer (per-user, no administrator rights required).
3. The build is not code-signed: if SmartScreen appears, choose
   **More info → Run anyway**.

### Linux

**AppImage (any distribution)**

```bash
chmod +x ALLAI-CHAT-<version>-x86_64.AppImage
./ALLAI-CHAT-<version>-x86_64.AppImage
```

On Ubuntu 22.04+ the AppImage runtime needs FUSE 2:
`sudo apt install libfuse2`. If the Chromium sandbox is blocked by your
distribution, start the app with `--no-sandbox` (less secure).

**Debian / Ubuntu (.deb)**

```bash
sudo apt install ./ALLAI-CHAT-<version>-amd64.deb
```

Then start **ALLAI-CHAT** from your application menu, or run `allai-chat`.

### Updates

- **Windows** and **Linux AppImage**: updates download in the background and
  install on restart. You can also use **Check for Updates…**.
- **macOS**: **ALLAI-CHAT → Check for Updates…** works even though releases are
  ad-hoc signed. The app asks GitHub for the latest release, downloads the
  matching Intel or Apple Silicon zip, verifies its SHA-256 checksum, replaces
  `/Applications/ALLAI-CHAT.app` after quitting and relaunches it. If the app is
  not in a writable folder (for example it is still running from a mounted DMG),
  the update falls back to the release page. A Developer ID signature is no
  longer required for updates; it is still needed to remove the first-launch
  Gatekeeper warning and for notarization.
- **.deb**: install the newer package over the old one.

Tabs and logins are preserved by updates. Set `ALLAI_DISABLE_AUTO_UPDATE=1`
before launching if you want to skip update checks entirely.

### Build from source

Requirements: Node.js **22.12+** (Electron 44 and Vite 7), npm. On Apple
Silicon, use an arm64 Node build (for example via `nvm`) so Electron and the
native modules are installed for the right architecture.

```bash
git clone https://github.com/sotger/allai-chat.git
cd allai-chat
npm install
npm run dev
```

Build installers locally:

```bash
npm run dist:mac        # macOS DMG for the current architecture
npm run dist:mac:all    # macOS DMGs for Intel + Apple Silicon
npm run dist:win        # Windows NSIS installer (also cross-builds from macOS)
npm run dist:linux      # AppImage + .deb (build on Linux)
```

Artifacts are written to `dist-electron/`. Official release builds are produced
by the [release workflow](.github/workflows/release.yml) for macOS (arm64 and
x64), Windows (x64) and Linux (x64).

## Using the app

1. Click **+ Add service** (or `Cmd/Ctrl+T`) and pick a provider.
2. Sign in as you normally would on that website — for example
   **Continue with Google**. When the site hands the login to a provider the app
   cannot run, macOS finishes it in Safari and brings the session (and you) back
   automatically; the dialog for it appears on the first launch if a permission
   is missing.
3. Click another tab to switch services. Each tab keeps its own login.
4. To use a second account, add the same provider again; it gets its own session
   and is labelled `ChatGPT 2`, `Gemini 2`, etc.
5. Right-click a service in the sidebar to **rename** it, **reload**, **find**,
   **find across all services**, open **Settings**, **reset login info** for that
   tab only, **import cookies** from a browser, or toggle **Allow shared Google
   sign-in** for that tab.

Each tab has a separate cookie jar, so two tabs of the same service can stay
signed in to two different Google accounts. If shared Google sign-in is enabled,
a new tab starts with the saved Google session; for a tab that should use another
account, right-click it → **Reset login info**, then sign in with the other
account. The tab is marked as independent automatically and will not receive the
shared Google session again. Password, email-code and other login methods are
always per-tab and are never shared. Passkeys do not work inside Electron (see
[Known limitations](#known-limitations)); use **Import cookies…** when a service
offers nothing else.

### Permissions

Two macOS permissions belong to browser sign-in. **Full Disk Access** is the only
one that is required; the app checks it when it starts and shows a dialog with a
checklist, so nothing is missing halfway through a login. The optional Safari
control is checked only when you ask for it, because the request itself makes
macOS show its Automation prompt:

| Permission | Needed for | If it is missing |
| --- | --- | --- |
| **Full Disk Access** | Reading the session cookie Safari wrote for the service | The handoff cannot take the session over; the dialog has a button that opens the right pane |
| **Control Safari** (Automation) | Pressing “Sign in” / “Continue with Google” in the browser, and closing the tab it opened | Optional — you click in Safari yourself |

Safari additionally needs **Develop → Allow JavaScript from Apple Events**
(Safari → Settings → Advanced → *Show features for web developers* first). Without
it the app can still open Safari and take the session back, but it cannot press
the button for you.

Both grants are tied to the app signature, so a rebuilt or updated app may have
to be added again. Nothing else in the app needs them: the history index, search
and sync work without any permission.

### Search across services

Press `Cmd/Ctrl+Shift+F` (or use **View → Find in All Services…**). The panel
merges three sources, in this order:

1. **Indexed history** — conversations captured on this machine. Every chat you
   open is stored after it renders, so closing the tab no longer makes it
   disappear from search. Results show the title, a snippet and the age of the
   capture; a result marked **title only** was collected from the service's chat
   list before its text was read.
2. **Open pages** — the live text of the tabs, including phrases split across
   inline elements. This is also where **chat title** hits come from: clicking
   one opens that chat first and then highlights the match.
3. **ChatGPT's own index** — ChatGPT keeps a server-side full-text index of all
   conversations, including ones this app never opened. When a ChatGPT tab is
   present, its search results appear above the local ones. Claude, Perplexity
   and the rest do not expose a usable history search, so they rely on the local
   index.

#### Local history index

The index lives in `history/entries.jsonl` inside the app's data folder. Only
the rendered conversation text is kept, the sidebar is stripped before capture,
and nothing is uploaded. **Settings → History search** has two switches:

- **Index conversations locally** (on by default) — capture as you browse, and
  answer search queries from the index.
- **Fill older chats in the background** (off by default) — a hidden window
  walks the service's chat list one conversation at a time. It is deliberately
  slow: sequential requests, a 3–8 second pause between chats, an occasional
  longer break, and an immediate stop on `429`/`403`, a captcha or a
  "verify you are a human" page. The window is positioned off-screen with zero
  opacity instead of being hidden, because a hidden window reports
  `document.visibilityState = "hidden"`, which several services treat as a bot
  signal.

**Index now** covers **every loaded service**, starting with the active tab and
then continuing in sidebar order. It works from the local queue, not only from
what the sidebar shows right now: a conversation whose title was harvested
earlier is re-read even after it has scrolled out of the visible chat list, and
ChatGPT project chats are reached the same way. The confirmation shows how many
conversations are queued per service and a rough total estimate (page load +
settle + the pause between chats); **Only <service>** limits the run to the
current tab. While it runs, a bar at the bottom of the window shows the service
and its position in the batch (`Indexing Claude 3/7`), the current conversation,
the processed/total count and **Stop**, which stops the whole batch. A manual
run ends with one report: saved, attempted, not read and how many conversations
are still left in the queue, with failures grouped by service and linked.
Automatic top-ups never open that report. Progress is not resumed automatically
after a restart — press **Index now** again.

Queued rows that point at the same conversation under two URL variants (for
example a short and a slugged ChatGPT project address) are collapsed, and a row
whose chat already has text is dropped, so a run does not re-read the same chat.

**Unindexed panel.** `Cmd/Ctrl+Shift+U` (or the **▤** button in the top bar)
opens a right-hand panel with the conversations that have a title but no text
yet, grouped by service. The header shows how many are indexed and how many are
waiting; during a run it shows the remaining count, saved/failed and the current
conversation, with **Stop**. Clicking a row opens that chat in its tab and the
row disappears once the text is captured. **Refresh list** re-reads the service
sidebars for new titles, and **×** removes a row from the queue. A manual run
works through the whole queue (2,000 chats per service is only a runaway guard),
so **Stop** is the way to end it early. The width is remembered per machine.

The harvester follows a **View all** link — Perplexity's `/library`, Claude's
`/chats` — and scrolls the main list, including virtualized tables and rows that
are rendered without links, so the whole history reaches the queue. Utility
pages (`/chats`, `/library`, `/projects`, `#subscribe`, sign-in screens) and
private-link/access walls are never stored as conversations.

Services are read one after another, each in its own hidden window, with an
extra 15–30 second pause between them, so the switch from one site to the next
does not look like a burst.

**Keeping the index current.** With background indexing on, the app also does a
small top-up pass: two minutes after a service is added (including one that was
removed and added back) and then at most once every six hours per service, it
re-reads the chat list and reads up to fifteen conversations that have no stored
text yet. A chat deleted in the service disappears from the list, so it is not
re-indexed; the old local copy is dropped when the tab is closed, because closing
a tab already wipes that service's profile.

**Clear index** deletes the local file.

#### Sync and backup

**Settings → Sync & backup** can keep a copy of the index on several computers
without a backend:

- Choose a folder that your cloud client already synchronizes — iCloud Drive,
  Google Drive, OneDrive, Dropbox, Nextcloud or a mounted network share. The app
  shows the folders it can detect on macOS, Windows and Linux; each detected
  cloud account gets its own button (two Google Drive accounts are labelled with
  their addresses), the active one is checked, and another folder can be chosen
  at any time with **Change…**.
- The app writes `allai-history-<device>.json` there two minutes after a change,
  every ten minutes and on launch. It also reads the other devices' files and
  merges their conversations into the local index. Only the cloud client
  transfers data; ALLAI-CHAT opens no network connection for this. A file that
  is still uploading, not downloaded yet or damaged is counted and named in the
  settings line, and the next sync retries it.
- **Change…** writes a fresh snapshot into the newly chosen folder immediately.
  If the JSON file is deleted or moved, the next sync recreates it.
- Entries are matched to a local tab by service, then by tab label, then by host.
  If two tabs of the same service could match and neither label is unique, the
  row is skipped rather than mixed between accounts. Give such tabs different
  labels (double-click a tab to rename it).
- **×** on a queue row and **Clear index** propagate to the other devices;
  closing a service tab only drops that machine's copy.
- **Export…** writes the same JSON file to a location of your choice. **Import…**
  merges one back. Both work without enabling cloud sync.

The file contains the captured conversation text, so treat the folder like the
index itself. It is not encrypted by the app.

### Send a prompt to all services

Press `Cmd/Ctrl+Shift+Enter` (or use **View → Send Prompt to All Services…**, or
the **⇉** button in the top bar). Type the prompt once and confirm:

- **Start a new chat first** (on by default) clicks each service's own "New
  chat" control, or opens its known new-conversation address, before typing. The
  prompt therefore never lands in the conversation that happened to be open.
  Untick it to append to the open chat instead.
- By default the text is **inserted** into every open service and nothing is
  sent. Review each tab and press Enter yourself.
- Tick **Also press send** to submit immediately. The app clicks each service's
  send button, or presses Enter when no button can be identified.
- The result list shows every service, whether a new chat was started, and
  whether the text was inserted.

Injection uses native input events, so React, ProseMirror and similar editors
register it as normal typing. Background tabs are filled too — you do not have to
switch between them. **Sending** briefly makes each tab visible and focused,
because several services ignore a click while their tab is in the background;
the app returns to the tab you were on. The row reports a service that kept the
text in the composer instead of claiming it was sent. Services that block
scripted input (or are still loading) are reported in the result list instead of
failing silently.

| Shortcut | Action |
| --- | --- |
| `Cmd/Ctrl+1…9` | Switch to service 1–9 |
| `Cmd/Ctrl+T` | Add service |
| `Cmd/Ctrl+W` | Close current service |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Next / previous service |
| `Cmd/Ctrl+R` | Reload service |
| `Cmd/Ctrl+Shift+R` | Force reload (ignore cache) |
| `Cmd/Ctrl+F` | Find in page |
| `Cmd/Ctrl+Shift+F` | Search all services |
| `Cmd/Ctrl+Shift+U` | Unindexed conversations panel |
| `Cmd/Ctrl+Shift+L` | Snippets panel |
| `Cmd/Ctrl+Shift+Enter` | Send a prompt to all services |
| `Cmd/Ctrl+Plus` / `-` / `0` | Zoom in / out / reset |
| `Cmd/Ctrl+J` | Downloads |
| `Cmd/Ctrl+,` | Settings |

Closing a tab deletes that tab's profile (cookies, cache, storage) from disk, so
reopening it means signing in again. This keeps stale credentials from piling up.

### Known limitations

- The local index only contains what the app has seen: conversations you opened,
  plus whatever the background pass managed to read. A chat that was never
  opened and never backfilled cannot be found.
- ChatGPT history search uses an undocumented endpoint of the web app. It is
  treated as an optional accelerator: if it changes or fails, local search keeps
  working and the section simply stays empty.
- A few sites load a third-party session-replay SDK that can spin the renderer
  inside Electron. Suno is the current example: its login popup is handled
  correctly, but the page itself may stay on “Redirecting…”. Use the **↗** button
  in the top bar to open that page in your normal browser until the upstream
  issue is fixed.
- “Reuse one Google sign-in” copies Google session cookies between local service
  profiles. It removes repeated password prompts, but it is still a shared
  session: leave it off if you want every tab to be completely independent.
- Cloud sync is file-based and last-write-wins per conversation. Two computers
  editing the same chat at the same moment keep the richer/longer capture; a
  deletion propagated from another device can win over an older copy. The file
  is not encrypted by the app.
- Passkeys and security keys are not supported: Electron has no authenticator
  UI, so the app rejects WebAuthn requests and shows a notice. Apple ID's
  **Sign in with iPhone**, Google passkeys and similar buttons cannot finish
  here — sign in with the account password and use the phone for the two-factor
  code instead.
- A passkey prompt on Google's own page no longer sends you to Safari when the
  tab already has a Google session: it stays in the app, explains that passkeys
  cannot run there, and leaves the password / 2FA path available. Apple ID,
  Microsoft and popup-based passkey logins still open Safari, where a passkey
  can actually be used.
- A sign-in that is verified after the handover can report itself: one reload is
  spent checking that the service accepted the session, and if it still shows a
  sign-in page the app says so instead of pretending it worked. The full
  decision tree is written to `browser-sign-in.log` with one flow id per
  attempt, and error-page hosts are logged without query strings.
- If the Safari handoff does not bring a session over, the app keeps a small
  log at `browser-sign-in.log` in its data folder (hosts and counts only, never
  cookie values); `denied` there means the Full Disk Access grant is missing.
- **Import cookies…** is a snapshot, not SSO: the cookies expire, and a service
  that refreshes its session token may drop the imported one. The Safari route
  needs macOS and Full Disk Access for the app; a rebuilt (or updated) ad-hoc
  build can lose that grant and has to be re-added. Cookies exported from Safari
  carry a macOS user agent while the app presents Chrome/Windows, so a
  Cloudflare-protected site may still ask for a challenge.
- The browser handoff reads Safari, so it exists only on macOS. On Windows and
  Linux the app uses an in-tab login plus the stored Google session, and
  **Import cookies…** for services that cannot finish a login there; a Chrome /
  Edge cookie-store adapter would be separate work.
- macOS builds are ad-hoc signed, so the first launch still needs right-click →
  Open and the app is not notarized. Updates themselves no longer require a
  Developer ID: the fallback updater replaces the bundle and verifies the
  downloaded zip. See [docs/SIGNING.md](docs/SIGNING.md) for signing.

## Security and privacy

ALLAI-CHAT is a local browser shell. It does not have a backend, an account
system, telemetry, crash reporting or analytics. The search history index is a
local file in the app's data folder; it is never uploaded by the app and can be
deleted from **Settings → History search → Clear index**. Cloud sync is opt-in
and only writes a file into a folder you choose; your existing cloud client
(iCloud Drive, Google Drive, OneDrive, Dropbox, …) performs the transfer. Network
traffic comes from the AI websites you open, plus the update check against
GitHub Releases (no identifiers are sent). **Import cookies…** only writes into
the selected tab's own profile: cookie values are never logged, indexed or
included in sync/export files.

What the app itself stores:

| Platform | Location |
| --- | --- |
| macOS | `~/Library/Application Support/ALLAI-CHAT` |
| Windows | `%APPDATA%\ALLAI-CHAT` |
| Linux | `~/.config/ALLAI-CHAT` |

This folder contains only window state, the tab list and per-tab Chromium
profiles (cookies and site storage). The app never sees or stores your passwords:
sign-in happens on the provider's own website, and cookies are handled by
Chromium. Deleting a tab removes its profile from disk.

Hardening in the current build:

- `contextIsolation` enabled and `nodeIntegration` disabled for the UI; the
  renderer can only call the small IPC surface exposed in `src/preload`.
- Guest pages may only navigate to `http(s)`. Other schemes and popups are
  blocked; ordinary links open in your system browser.
- Permission requests are allow-listed: notifications, fullscreen, pointer lock
  and storage access. Camera/microphone access always shows a native
  confirmation for the requesting site; clipboard **read**, geolocation and idle
  detection are denied.
- Popups get an in-app, session-sharing window only for trusted sign-in hosts
  (Google, Microsoft, Apple, GitHub, the service's own domain). Everything else
  opens in your system browser, so a page cannot show you a chromeless login
  form for an unrelated site.
- A Content-Security-Policy limits the app's own UI to local resources.
- No `eval`, no remote code, no third-party scripts in the app shell.

Privacy notes:

- The AI services you open have their own terms and privacy policies and will
  receive the usual browser data (IP address, cookies, user agent).
- To let Google/Microsoft sign-in work inside an Electron window, the app
  presents a regular Chrome user agent and client hints on the page level. This
  happens locally; no additional data is sent anywhere.
- Release builds are unsigned. If you prefer, build from source or verify the
  artifacts from the GitHub Actions run for the release.

If you find a security issue, please follow [SECURITY.md](SECURITY.md) instead of
opening a public issue.

## Tech stack

Electron 44 · Chromium 152 · React 19 · TypeScript · Zustand · Vite 7 ·
electron-vite · electron-builder · electron-updater.

```
src/
├── main/index.ts        # window, tab state, sessions, menus, IPC
├── preload/
│   ├── index.ts         # window.allai bridge
│   ├── webview.ts       # guest preload (main-world fingerprint patch)
│   └── fingerprint.ts   # self-contained Chrome fingerprint script
├── shared/              # types, provider list, tab helpers, IPC contract
└── renderer/src/        # React UI: sidebar, service host, add-service dialog
scripts/
├── generate-icon.mjs    # dependency-free app icon generator
└── install-mac.mjs      # build + install into /Applications
```

### Maintainer notes

- `out/preload/webview.cjs` must stay in `build.asarUnpack`: Electron loads guest
  preloads through Node's `require`, which cannot read asar archives. Without it
  Google shows "This browser or app may not be secure".
- Keep the user agent and client-hint values in `src/main/index.ts` in sync with
  `src/preload/webview.ts`.

## License

MIT — see [LICENSE](LICENSE).

ALLAI-CHAT is based on [AI BANK](https://github.com/onlyvictus-bit/ai-bank) by
Sakthi Kuppan (MIT). The multi-panel broadcast dashboard was replaced with the
tabbed browser you see here.

ALLAI-CHAT is not affiliated with OpenAI, Anthropic, Google, Microsoft or any
other AI provider. All product names and trademarks belong to their owners.

## Acknowledgements

Huge thanks to **Sakthi Kuppan**, author of
[AI BANK](https://github.com/onlyvictus-bit/ai-bank) — the original project this
app is based on. AI BANK provided the Electron shell, the tab and session
foundation, and the initial service integrations. Without that work ALLAI-CHAT
would not exist. Thank you for releasing it under the MIT license.

The multi-panel broadcast dashboard from AI BANK was replaced with the tabbed
browser you see here, but the core idea — many AI services in one isolated
Electron app — came from that project.

Thanks also to the Electron, React, Vite, electron-vite and electron-builder
teams for the tools that make this app possible.
