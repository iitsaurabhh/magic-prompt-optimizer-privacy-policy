# ShowRunner

One-operator show control for live production: slides, video and music from a
single laptop, with a real blackout, on a screen the audience never sees.

Open `index.html` in Chrome. That's the whole install.

---

## The idea, and why it isn't a split screen

The instinct is to split one screen in half — YouTube on the left, slides on the
right. That can't work, because the projector mirrors whatever is on that screen.
Half your monitor cable would carry the YouTube page: the search box, the
thumbnails, the comments, the next-video sidebar. The audience would see all of
it.

The split that actually solves the problem is **by window, not by half**:

```
   MacBook screen                          Projector
 ┌───────────────────────┐              ┌──────────────────┐
 │  CONTROL              │              │  OUTPUT          │
 │                       │              │                  │
 │  cue list             │  ──drives──▶ │  the current cue │
 │  preview (next cue)   │              │  and nothing     │
 │  program (mirror)     │              │  else            │
 │  YouTube deck         │              │                  │
 │  BLACKOUT             │              │                  │
 └───────────────────────┘              └──────────────────┘
      you see this                        they see this
```

Two browser windows. The control window is everything you need to run the show.
The output window is a blank window this page opened and now writes into
directly — it renders only what you have taken to Program. Because the control
page opened it, they share an origin and a live window handle, so there is no
server, no websocket, no network. It runs from a file on your desktop.

This is the same Preview/Program model that broadcast desks and ProPresenter
use, and it is what makes your third problem disappear: you can scroll the cue
list, load a different slide, fix a typo and line up the next video while the
audience keeps looking at whatever is on Program. **Preview is private. Program
is public.** Nothing you do on the left goes out until you press GO.

---

## Your three problems

**Two laptops.** Gone. The YouTube deck lives in the control window, which is
never projected. You can search, cue, scrub and change tracks in front of a full
house and no one sees it.

**Two audio cables.** Also gone, and this is worth saying plainly: you needed two
cables because you had two computers. One computer needs one cable. Everything —
music deck, video audio, stings — leaves through the Mac's single output.

If you *want* them split (music on one mixer channel, video on another, so the
sound engineer can fade them independently), open **Audio Outputs…** and point
the program video at a second interface. One caveat you should know before you
buy anything: this works for your own video and audio files, but **not for the
YouTube deck**. YouTube plays inside a cross-origin iframe, and no web page can
re-route audio out of one. So the split you can have is: YouTube follows the Mac's
default output, your video files go where you send them. If you need true
independent faders on both, put the entry music in as a local file on Deck B
instead of using YouTube, and route both.

**The blackout gadget.** It's a button now, and the `B` key. It fades a black
layer over the output window in about a fifth of a second. The cue underneath
stays loaded, so `B` again brings it straight back. Video keeps playing behind
the black — press it mid-VT and the audio carries on, which is usually what you
want during a changeover.

---

## The music side: Spotify, playlists, and start times

**Spotify cannot be built into this, and you should not want it to be.**

Two separate reasons, both hard:

1. *Technically.* Spotify's embed plays 30-second previews. Full playback needs the
   Web Playback SDK, which requires Premium, an OAuth login flow and a registered
   app — and it still can't be driven reliably enough to trust at 8pm.
2. *Contractually.* Spotify's terms cover personal listening, not public
   performance. Playing it at a ticketed show is outside what that account allows;
   Spotify sells a separate product for venues. This isn't a technicality — it's
   why no professional playback tool integrates it either.

**But your instinct was right — you just aimed it at the wrong screen.**

A half-and-half layout can't work on the *projected* screen. On your *laptop*
screen it's simply window management, and it is exactly the right answer:

```
                MacBook screen                          Projector
 ┌─────────────────────┬─────────────────────┐      ┌──────────────┐
 │  Spotify / YouTube  │  ShowRunner CONTROL │      │              │
 │  in a real browser  │                     │──▶   │ current cue  │
 │  or the desktop app │  cue list, preview, │      │ only         │
 │                     │  blackout, video    │      │              │
 │  all three playlists│                     │      │              │
 └─────────────────────┴─────────────────────┘      └──────────────┘
```

The control window is never projected, so anything you put beside it is equally
private. Put the real Spotify app on the left — house playlist, entry playlist,
exit playlist, search, everything Spotify does — and ShowRunner on the right.
macOS Split View, or just two windows side by side.

Nothing needs integrating. All audio leaves through the Mac's single output, so
it's still one cable.

### What this means per playlist

| | Where it lives | Why |
| --- | --- | --- |
| **House music** | Real Spotify window | Runs 40 minutes unattended. Precision irrelevant. |
| **Exit music** | Real Spotify window | Same. Hit play and walk away. |
| **Entry music** | **Deck B, as a local file** | Must start on a mark, at an exact point, and hand off to a video. |

That last row is the one that matters, and it's why Deck B now has a **start
time** box. Type `0:13` and the deck parks there — play, stop and fade-out all
return to that point, not to zero. The artist who says "it starts from the 13th
second" is handled: you set it once at soundcheck and never think about it again.

### The one real gap

ShowRunner's **DUCK** (auto-fade the music when a video cue goes live) can only
fade decks it owns. It cannot fade the Spotify app — no web page can reach
another application's audio. So:

- Entry music on **Deck B** → DUCK works, the handoff is one keystroke.
- House or exit music in Spotify → fade it on the mixer, or just pause Spotify.
  Neither is time-critical.

This is the concrete reason to put the entry track in as a file. It's also what
every professional playback rig does, for the same reason.

### YouTube playlists

Deck A now takes playlist links as well as single videos. Paste
`youtube.com/playlist?list=…` (or a watch URL carrying `&list=`) and the ⏮ / ⏭
buttons walk the tracks, with the position shown next to them. A `&t=` in the
link pre-fills the start box automatically.

Caveats worth knowing before you rely on it: auto-generated mixes (`RD…` lists)
and private playlists don't load through the embed API, and any video whose
uploader disabled embedding will refuse to play. Ads still apply. For the house
playlist that's survivable; for the entry cue it isn't.

---

## Set up before doors

1. Plug in the projector. Set the Mac to **Extended Display**, not Mirroring —
   System Settings ▸ Displays ▸ Use as *Extended Display*. If it's mirroring, the
   whole idea collapses back into the problem you started with.
2. Open `index.html` in Chrome on the laptop screen.
3. Click **Open Output**. Drag that window onto the projector and press **F**.
   (On Chrome you may get a permission prompt to place it automatically — allow
   it and it lands on the right screen by itself.)
4. **Link Media Folder…** and pick the folder holding tonight's images and videos.
5. Build the cue list, or **Load Show** from a saved `show.json`.
6. Play one video all the way through once. The browser decodes and caches it,
   and the first frame of a cold video is where stutters happen.
7. Test the blackout. Test the audio cable using the music deck, not a system
   sound — system sounds can go to a different output than the browser.

---

## Running it

| Key | What it does |
| --- | --- |
| `Space` / `Enter` | GO — take Preview to the projector |
| `↑` `↓` | Move the Preview selection (audience sees nothing) |
| `B` | Blackout on / off |
| `F` | Fullscreen the output window — press it *in that window* |
| `F8` | Fade every audio deck out |
| `1`–`9` | Jump Preview to that cue |

Keys pressed in the output window are forwarded to the control window, so a
stray click on the projector display doesn't lock you out mid-show.

**The entry-song-into-video handoff**, which was the sequence that needed two
machines: put the entry track on **Deck B** as a local file, set its start time
(`0:13` if that's where the artist wants it), tick **DUCK** on the video cue
(it's on by default for video), and press GO when they hit the mark. The music
fades over 1.4 seconds while the video takes the screen. One machine, one
keystroke.

---

## Cue types

- **Image** — a JPG or PNG, letterboxed to fit.
- **Video** — plays with sound on the projector. Optional loop. The control
  window shows a muted mirror so you can see where the playhead is.
- **Text** — a headline and an optional sub-line, scaled to the projector.
- **Black** — an explicit black cue, for changeovers you plan rather than punch.

Saved shows store file *names*, not file contents — a browser can't reopen a
local file on its own. That's what **Link Media Folder…** is for: one gesture at
load-in re-attaches every file the show references. Keep the media in one folder
and the show file travels fine between machines.

---

## Things to know before you rely on this

**YouTube is the weak point, and it is not a weakness of this tool.** Playing a
live show off YouTube means an ad can land on your entry music, the video can be
pulled or region-locked, embedding can be disabled by the uploader, and the venue
wifi can drop at exactly the wrong moment. Deck A is here because you asked for
it and it's genuinely useful in rehearsal — but for anything that matters, put
the audio on Deck B as a local file. Every professional playback tool works from
local files for exactly this reason. Separately, playing recorded music at a
public event usually needs a performance licence in your territory; that's
between you and the venue, and most venues already hold one.

**Use Chrome.** Safari's support for per-element audio routing is newer and less
consistent, and Chrome's window-placement API is what lets the output window find
the projector on its own.

**Don't close the laptop lid mid-show.** The page warns you before it unloads,
but a sleeping Mac takes the output window with it.

---

## If you'd rather not maintain this

Worth knowing, honestly: **FreeShow** and **OpenLP** are free, mature and do all
of the above plus song lyrics and scripture; **ProPresenter** is the industry
standard and costs real money; **QLab** on Mac is the serious answer for audio
cue stacks. If your shows grow past a cue list and two audio decks, they will
beat a single HTML file.

This exists because your actual need is narrow — slides, a video, two audio
sources and a blackout — and a 1,000-line file you can read start to finish has
no licence server, no update that breaks on show day, and no feature you have to
navigate around at 7:55pm.

---

## Verified

Three suites run against real Chromium via Playwright: 68 checks covering the
output window handshake, cue rendering for all four types, video playback and
teardown on the projector, mirror sync, blackout behaviour under load, key
forwarding, reordering, deletion, persistence, timecode and YouTube-URL parsing
(videos, playlists, `youtu.be`, shorts, `&t=` offsets), and Deck B cue-point
behaviour across play, stop and fade.
