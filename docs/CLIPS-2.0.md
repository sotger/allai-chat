# ALLAI-CHAT 2.0 — clips

The 2.0 line adds one idea: **text should be able to move between your own tabs**,
because that is the thing a tabbed browser cannot do. Nothing else about the app
changes — it is still a plain wrapper around the services' own pages: no API
keys, no proxying, no telemetry, and the relayed text goes from one of your tabs
into another of your tabs, never through a server.

Everything in this file is available in `2.0.0-beta.1`.

## 1. Relay — send what you selected to another service

Select an answer in any page, right-click, choose **Send selection to ▸**, pick a
service (or **All services**). The text is inserted into that service's message
box, with the caret at the end. It is **not sent**: you press Enter, exactly as
when you type.

- The insertion reuses the broadcast feature's composer detection and native
  `insertText`, so a service that accepts "send to all" accepts a relay. There is
  one implementation, not two.
- **No marker in the text.** The text is inserted exactly as it was selected —
  nothing is prepended, so the receiving model sees the user's own words. Where
  it came from is shown **on the snippet row** in the panel (a small service
  label), not in the text.
- **The target comes forward.** After the insert succeeds, the app switches to
  the tab that received the text, so "send this to Suno" ends with Suno on screen
  instead of a silent background edit. For *All services* the current tab stays
  where it is: there is no single destination to show.
- The insert is verified: the composer is read back and compared with the text.
  If it cannot be read (a re-mounted editor), the app says so instead of claiming
  success, and never types the same text twice.
- The items appear for a selection **anywhere**, including inside a service's own
  editor (ChatGPT's canvas / artifact frame is an editable document — hiding them
  there was the first beta's bug). When the clicked frame reports no selection
  text, the frames are asked directly, the clicked one first.
- Every service item carries the same coloured badge as the sidebar, so several
  tabs of different services are told apart at a glance.
- The current tab is not offered as a target.

## 2. Snippets — saved clips

**Save selection as snippet** puts the text into the right-hand panel, under
**Snippets**. A snippet keeps a title derived from its first line, the text, the
source service and timestamps.

- Saving opens the panel and pulses the new row for a moment, so the snippet is
  easy to find in a long list.
- The service the text came from is shown as a small outlined sticker on the row.
  That label is presentation only: the text that gets pasted into a service is
  untouched.
- **Rest the pointer on a row** to read it: a viewer opens next to the cursor with
  the full text, the character count and the date. It opens to the right when
  there is room and flips to the left at the window edge, so the narrow panel
  never clips it; Escape closes it.
- **Colour:** right-click → *Colour ▸* paints the row (eight muted colours, or
  *None*). The tint, the dot and the sticker follow the colour; the id is stored
  with the snippet.
- Click a snippet → the same service picker → it is pasted into that tab, and
  that tab is brought forward.
- **Right-click** a snippet for the management menu:
  *Paste into ▸ · Rename… · Copy text · Append clipboard text · New snippet from
  clipboard · Delete snippet*. *Rename…* opens an inline editor in the row (Enter
  saves, Escape cancels) and the custom name is stored with the clip.
- **＋** in the Snippets toolbar creates a snippet from the clipboard.
- `×` deletes it.
- Stored in `snippets/snippets.json` inside the app's userData folder, written
  atomically (temp file + rename). **Not** part of the history cloud sync: a 1.x
  device with the same sync folder would not know what to do with it.
- Caps: 500 snippets, 200 000 characters each.

## 3. Live clips — removed

The first betas could watch a tab and capture the next answer while the model
was writing. It was removed on 2026-11-30: the state machine ("waiting" /
"streaming" / "ready", a pulsing dot, a 5-minute cap) was too hard to read in
practice, and the detector only recognises the "Stop generating" labels of the
big chat services, so on anything else it either waited forever or took a partial
answer. `src/shared/live-capture.ts`, `src/main/live-clips.ts` and their tests are
gone.

Nothing replaces it, by design: **select the answer and save it as a snippet**
is an explicit action with an obvious result. The detector can come back later as
part of chains (see section 5), where a hop needs to know that an answer is
finished — not as a standalone panel.

## 4. Beta-only packaging

Historical: this describes the 2.0.0-beta.1/beta.2 pre-releases. Stable 2.0.0
ships as **ALLAI-CHAT** with `com.allaichat.app` and the 1.x profile.

The beta is a **separate application**, so it can sit next to 1.9.2:

| | 1.x | 2.0 beta |
| --- | --- | --- |
| App | `/Applications/ALLAI-CHAT.app` | `/Applications/ALLAI-CHAT 2.0.app` |
| Bundle id | `com.allaichat.app` | `com.allaichat.app.beta` |
| Profile | `Application Support/ALLAI-CHAT` | `Application Support/ALLAI-CHAT 2.0` |
| Icon | navy, coloured bubbles | violet, cyan/pink bubbles, white **2** badge |

Consequences worth knowing:

- The beta starts with an **empty profile**: log in to the services again there.
  1.9.2 keeps its own logins untouched.
- To test the beta with your existing logins, point it at a *copy* of the 1.x
  profile: `cp -R "~/Library/Application Support/ALLAI-CHAT" /tmp/allai-2x` and
  launch with `ALLAI_USER_DATA_DIR=/tmp/allai-2x`. Never point both builds at the
  same live profile.
- Full Disk Access is granted per bundle id, so the Safari handoff in the beta
  needs its own grant.
- The beta will not auto-update into a stable release and 1.x will never see a
  beta: GitHub's `releases/latest` skips pre-releases.

## 5. What is not in this beta

- Chains / arrows between services (the graph window). 2.0 ships the relay
  primitive first; a chain is a saved relay with an automatic hop, and the
  automatic hop needs a reliable "the answer is finished" signal — the removed
  live-capture detector was the first attempt at one.
- Cloud sync of snippets (see above).
- Images and archives in the media-download rule (unchanged from 1.9.2).
- Clips are not in the local history index: they are deliberately a separate,
  small store.
