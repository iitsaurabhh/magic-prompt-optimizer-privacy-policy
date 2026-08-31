# Tests

Drive the real app in real Chromium. No mocks — the output window is a genuine
second browser window, and video cues are genuinely decoded and played.

```bash
npm i -D playwright && npx playwright install chromium
npx http-server -p 8099 -s ..        # serve showrunner/ on :8099
node generate-fixtures.mjs .         # writes media/ fixtures via canvas capture
node 01-output-and-blackout.mjs
node 02-media-cues.mjs .
node 03-music-decks.mjs .
```

`01` covers the output-window handshake, cue rendering, taking cues to Program,
blackout behaviour (including browsing cues privately while blacked out), key
forwarding from the output window, and persistence.

`02` covers image and video cues end to end: the file-chooser flow, auto-naming,
playback and visibility on the projector, mute state on the control-room mirror,
playhead sync, teardown when switching away, reordering and deletion.

`03` covers the music decks as pure logic plus behaviour: timecode parsing
(`13`, `0:13`, `1:02:03`, `1m13s`), YouTube URL parsing across watch links,
`youtu.be`, shorts, playlists, combined video+list links and `&t=` offsets, and
Deck B's cue point across park, play, stop, fade-out and mid-playback edits.

A `net::ERR_CONNECTION_RESET` for youtube.com is expected offline — it exercises
the fallback that disables Deck A with a warning instead of breaking the page.
