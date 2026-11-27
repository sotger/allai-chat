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
- **Provenance.** By default the text is prefixed with `From <service>:`, so the
  receiving model knows it is looking at somebody else's answer. Turn it off in
  the same context menu (*Include the source label*); the preference is
  `relayProvenance` and persists.
- The items appear for a selection **anywhere**, including inside a service's own
  editor (ChatGPT's canvas / artifact frame is an editable document — hiding them
  there was the first beta's bug). When the clicked frame reports no selection
  text, the frames are asked directly, the clicked one first.
- Every service item carries the same coloured badge as the sidebar, so several
  tabs of different services are told apart at a glance.
- The current tab is not offered as a target.

## 2. Snippets — saved clips

**Save selection as snippet** puts the text into the right-hand panel, under
**Clips**. A snippet keeps a title derived from its first line, the text, the
source service and timestamps.

- Click a snippet → the same service picker → it is pasted into that tab.
- **Right-click** a clip for the management menu:
  *Paste into ▸ · Rename… · Copy text · Append clipboard text · New clip from
  clipboard · Delete clip*. *Rename…* opens an inline editor in the row (Enter
  saves, Escape cancels) and the custom name is stored with the clip.
- **＋** in the Clips toolbar creates a snippet from the clipboard.
- `×` deletes it.
- Stored in `snippets/snippets.json` inside the app's userData folder, written
  atomically (temp file + rename). **Not** part of the history cloud sync: a 1.x
  device with the same sync folder would not know what to do with it.
- Caps: 500 snippets, 200 000 characters each.

## 3. Live clips — wait for the answer, then take it

**Capture the next answer as a clip** starts watching the tab. The card appears
at the top of the Clips panel and moves through three states:

| State | Meaning | Card |
| --- | --- | --- |
| `waiting` | nothing new on the page yet | pulsing dot, "waiting for the next answer" |
| `streaming` | text is arriving | pulsing dot, growing character count, preview |
| `ready` | the page stopped writing | **dot stops pulsing**, "ready · N characters", `Paste into…` and `Save` |

Right-clicking a capture offers *Paste into ▸ · Save as a snippet · Take it now ·
Copy text · New clip from clipboard · Dismiss clip*.

The rule that matters: **a ready clip is signalled by movement stopping, not by a
new colour.** Ready cards are the only still cards in the app.

How it decides, in `src/shared/live-capture.ts` + `src/main/live-clips.ts`:

1. the conversation text (`main` / `[role=main]`) grows → something is arriving;
2. a visible control labelled like *Stop generating* is gone → the page itself
   says it stopped;
3. two flat samples (~2 s at a 900 ms poll) → it really stopped.

A clip becomes ready only when all three agree. Because (1) and (3) are
heuristics, `Take it now` is always available, and every capture is capped at
5 minutes and 6 cards.

### What a capture contains

**Everything that appeared after you started it.** Start it right after sending
the prompt and the clip is the answer. Start it in the middle of a streaming
answer and the clip begins mid-sentence — that is why the preview is shown
before you paste it.

## 4. Beta-only packaging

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
  automatic hop is the part that needs the live-capture detector to prove itself
  on real services first.
- Cloud sync of snippets (see above).
- Images and archives in the media-download rule (unchanged from 1.9.2).
- Clips are not in the local history index: they are deliberately a separate,
  small store.
