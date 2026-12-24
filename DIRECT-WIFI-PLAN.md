# Plan: tablets talk directly over wifi, at no cost, with the PC switched off

For an orchestrator (a lead agent handing work to helper agents). Written 2026-12-24.

## The goal in one paragraph

James wants the **website to only hand out the game's code**, and the **two tablets to talk
to each other directly over the home wifi**, and he wants to **spend no money**. Browsers
can do the direct part with WebRTC "data channels". One catch: two browsers cannot find
each other by themselves, so the site must still **introduce** them (a handful of small
messages at the start). After that the picture, sounds, buttons and taps go tablet to
tablet, and almost nothing passes through the site.

**The finish line:** James and his son can play together with **his computer switched
off**. The PC is fine as a test bench while this is being built, but a result that still
needs the PC running is not a finished result.

## Rule 0: spend nothing

- No paid plans, and nothing that asks for a credit card or a billing account.
- If any step shows a price, a card form or "enable billing", **stop and tell James**.
- Today's setup (a PC at home running the server) is already free and already works.
  Use it for testing and as a stopgap, but it is **not** the goal: James wants the PC off.
- Free things this plan may use: this PC, GitHub (the repo and its free page hosting),
  Google AI Studio's publish **only if** it works without a billing account, and a free
  public WebRTC introducer as a last resort.

## What exists already (do not rebuild)

Repo: `C:\Users\James\Soin_Moin\SoinMoin`, branch `multiplayer` (pushed to GitHub).

- `server.js` — serves the game and runs rooms (name + password) at `/ws`. It passes any
  message it does not recognise from one player to the other. **That is already enough
  to do the introduction; the server should not need changes for it.**
- `js/net/net.js` — host sends the picture (changes-only, zipped), sounds and button
  layout; guest sends buttons and taps. Reconnects automatically.
- `js/net/lobby.js` — the 2P button and host/join panel.
- `js/net/tools.js`, `js/net/tools-fun.js` — the host's sixteen helper tools.
- `nettest.html` — a page that checks one device can reach the room server it was
  loaded from. Opening `/nettest` on any address tells you if that address can do rooms.

Who is who: James hosts on a **Galaxy Tab S10 FE** (Chrome). His son joins on an **Amazon
Fire kids tablet** (kids browser). Both use touch, normally on the same home wifi.

## Other rules the orchestrator must keep

1. **Never make the host tablet do more work per frame.** A second-hero experiment that
   did was unplayably laggy on these tablets (parked on branch `two-heroes-experiment`;
   leave it alone).
2. **Two browser windows on the PC do not show tablet problems.** Every stage ends with
   James trying it on the real tablets before the next stage starts.
3. Work on a new branch `direct-wifi` cut from `multiplayer`. Commit only when James says
   so. Never change or push `main` without his OK.
4. Keep code comments in the plain, explanatory style the game's files already use.

## Stages

Stages 1 and 2 are two cheap questions. Answer both before building anything big.

### Stage 1 — Can the two tablets link directly? (free, at home)

Build a two-device check into `nettest.html`, served from the PC as today:

- Device A opens the page and gets a short code; device B opens the page and types it.
- They use a throwaway room on `/ws` to swap WebRTC offer / answer / candidates
  (ordinary JSON messages, which the server already passes along).
- The page reports in big plain words: **DIRECT LINK: YES or NO**, the there-and-back
  time in ms, and whether 5 seconds of game-sized traffic (60 messages a second of about
  4 KB) arrives without falling behind.

**Done when:** it shows YES between two browser windows on the PC.
**Check-in:** James runs it between the two tablets on home wifi.
**If the tablets say NO:** stop. Report why. Keep today's free PC setup; skip to
"If the answer is no" below.

### Stage 2 — Does James's AI Studio page work for this, for free?

Nobody knows yet whether the page AI Studio publishes can run the room server, or whether
Google will ask for billing. Find out without playing through it:

1. With James's OK, bring the current `multiplayer` branch into `main` and push.
2. James pulls in AI Studio (Settings, GitHub tab) and publishes.
   - If the publish screen asks for billing or a card: **stop** (Rule 0).
   - If the install step fails, the likely cause is the old `bun.lock` not listing the
     `ws` package; update or remove that file and try again.
3. On the Galaxy Tab, open `<published address>/nettest`. It says whether the live room
   connection works there. Do **not** play a full game through the published site yet.

**Done when:** we know three things: it published without billing (yes/no), `/nettest`
passes there (yes/no), and the Fire tablet can open the address once it is allowed in the
Amazon Parent Dashboard (yes/no).

### Stage 3 — Send the game over the direct link

Only if Stage 1 said YES.

In `js/net/net.js`, put sending and receiving behind one small "link" with two kinds:

- **relay** — today's WebSocket, unchanged.
- **direct** — an `RTCPeerConnection` with two data channels: one for small messages
  (buttons, taps, sounds, layout) and one for pictures.

How it should behave:

- Joining a room works exactly as now, through the site that served the page.
- As soon as the guest is in, the host offers a direct link through the room.
- If the direct link opens within about 5 seconds, the host sends a whole picture over it
  and stops sending pictures through the server. Small messages move over too.
- **Cost guard:** pictures may go through the server only when the page was loaded from
  a home address (`localhost`, `192.168.x.x`, `10.x.x.x`, `172.16-31.x.x`, `*.local`).
  On a public address the game is **direct only**: if the direct link fails there, show
  a plain message ("COULD NOT LINK DIRECTLY - PLAY FROM THE HOME ADDRESS") instead of
  quietly streaming through a hosted server.
- The room connection stays open but quiet, so reconnecting still works. Losing the room
  connection must **not** end a session whose direct link is still alive.
- The 2P panel shows which path is in use: **DIRECT (WIFI)** or **VIA SERVER**.
- The helper tools must work the same on either path.

**Done when:** in two PC windows the guest's picture still matches the host's exactly,
sounds/buttons/taps/tools all work, the panel says DIRECT, and blocking the direct link
falls back to VIA SERVER on a home address and to the plain message on a public one.
**Check-in:** James and his son play on the tablets (from the PC address) and say whether
it feels as good as, or better than, today.

### Stage 4 — Publish the direct version

Only if Stage 2 said it publishes free and `/nettest` passes, and Stage 3 feels good.

1. With James's OK, bring `direct-wifi` into `main` and push; James pulls and publishes.
2. If AI Studio offers a setting for the number of instances, set it to **one**. Rooms
   are kept in memory, so both tablets must reach the same copy to be introduced. If
   there is no such setting, test joining a few times; if joins sometimes fail with
   "no room", report it rather than paying for a fix.
3. Both tablets open the published address and play.

**Done when:** the panel says DIRECT (WIFI) on the published address and play feels the
same as from the PC.

## If the answer is no

Remember the finish line: PC off, nothing spent.

- **Stage 2 says NO (AI Studio needs billing, or rooms do not work there)** but Stage 1
  said YES: use GitHub's free page hosting for the game files, and a free public WebRTC
  introducer service to introduce the tablets, so James needs no server of his own and
  no PC. This depends on a volunteer-run service and moves the room password check into
  the page, so explain that to James and get his OK before building it.
- **Stage 1 says NO (the tablets cannot link directly):** then playing with the PC off
  would need a hosted server that carries the whole picture, which is exactly where
  costs and limits come in. Do not set one up. Tell James plainly, with the free options
  and their limits (AI Studio's free tier if Stage 2 passed; other free hosts that sleep
  when idle or cap daily use), and let him choose. Until then the PC setup still works.
- **Both say NO:** report it. The PC setup is what works; there is no free PC-off route.

## Suggested helpers

Keep it small; the stages depend on each other, so run them one after another.

- **Helper A:** Stage 1 check page.
- **Helper B:** Stage 3 link code, started only after Stage 1 says YES on the tablets.
- **Helper C (fresh eyes):** reviews Helper B's change and runs the PC tests, without
  being told what result to expect.

Stage 2 and Stage 4 are mostly James's own clicks in AI Studio; the orchestrator prepares
`main` and reads the results with him.

## What could go wrong

- The Fire kids browser may not allow WebRTC, or may hide the tablet's wifi address in a
  way the other tablet cannot resolve. Stage 1 finds this out cheaply.
- AI Studio may ask for billing, or its published page may not allow the room
  connection. Stage 2 finds this out before any building depends on it.
- Away from home (different networks) a direct link will often fail. With the cost
  guard, that means no play from the public address in that situation. James can lift
  the guard himself later if he decides a free host's limits are acceptable.
- AI Studio may rewrite files when James asks it to change the game. Pull from GitHub in
  AI Studio before editing there, and pull from GitHub here before more work.

## Not part of this plan

Two heroes at once; helper tools in the Mod Sandbox, Boss Arena, Crazy Land or Mini Games.
