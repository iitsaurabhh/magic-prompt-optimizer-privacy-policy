import { chromium } from 'playwright';
const SP = process.argv[2];
const errs = [];
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext();
const page = await ctx.newPage();
page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/youtube|ERR_CONNECTION/i.test(m.text())) errs.push('CONSOLE: ' + m.text()); });
await page.goto('http://127.0.0.1:8099/index.html');
await page.evaluate(() => localStorage.clear());
await page.reload(); await page.waitForTimeout(600);
let pass = 0, fail = 0;
const ok = (n, c) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}`); };

// ---- timecode parsing -------------------------------------------------
const tc = await page.evaluate(() => ({
  bare:   parseTime('13'),
  mmss:   parseTime('0:13'),
  mmss2:  parseTime('1:05'),
  hhmmss: parseTime('1:02:03'),
  hms:    parseTime('1m13s'),
  secs:   parseTime('13s'),
  empty:  parseTime(''),
  junk:   parseTime('abc'),
  fmt:    fmtTime(73),
}));
ok('parseTime "13" -> 13',           tc.bare === 13);
ok('parseTime "0:13" -> 13',         tc.mmss === 13);
ok('parseTime "1:05" -> 65',         tc.mmss2 === 65);
ok('parseTime "1:02:03" -> 3723',    tc.hhmmss === 3723);
ok('parseTime "1m13s" -> 73',        tc.hms === 73);
ok('parseTime "13s" -> 13',          tc.secs === 13);
ok('parseTime "" -> 0',              tc.empty === 0);
ok('parseTime junk -> 0',            tc.junk === 0);
ok('fmtTime(73) -> "1:13"',          tc.fmt === '1:13');

// ---- YouTube URL parsing ---------------------------------------------
const y = await page.evaluate(() => ({
  plain:    ytParse('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
  withT:    ytParse('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=13'),
  withHMS:  ytParse('https://youtu.be/dQw4w9WgXcQ?t=1m13s'),
  listOnly: ytParse('https://www.youtube.com/playlist?list=PLabcdefghijklmnop'),
  bothVL:   ytParse('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLabcdefghijklmnop&index=4'),
  shorts:   ytParse('https://www.youtube.com/shorts/dQw4w9WgXcQ'),
  bareId:   ytParse('dQw4w9WgXcQ'),
  junk:     ytParse('not a link'),
}));
ok('plain watch URL -> video id',        y.plain.video === 'dQw4w9WgXcQ' && !y.plain.list);
ok('&t=13 -> start 13',                  y.withT.start === 13);
ok('youtu.be ?t=1m13s -> start 73',      y.withHMS.video === 'dQw4w9WgXcQ' && y.withHMS.start === 73);
ok('playlist URL -> list id',            y.listOnly.list === 'PLabcdefghijklmnop');
ok('video+list URL -> both captured',    y.bothVL.video === 'dQw4w9WgXcQ' && y.bothVL.list === 'PLabcdefghijklmnop');
ok('shorts URL -> video id',             y.shorts.video === 'dQw4w9WgXcQ');
ok('bare 11-char id accepted',           y.bareId.video === 'dQw4w9WgXcQ');
ok('junk -> nothing',                    !y.junk.video && !y.junk.list);

// ---- deck A transport state (no network: player never becomes ready) ---
ok('skip buttons start disabled', await page.locator('#ytPrev').isDisabled() && await page.locator('#ytNext').isDisabled());
await page.fill('#ytUrl', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=13');
await page.click('#ytLoad');
await page.waitForTimeout(200);
ok('URL start time pre-fills the box', (await page.inputValue('#ytStart')) === '0:13');

// ---- deck B start offset ---------------------------------------------
const fcp = page.waitForEvent('filechooser');
await page.click('#fxPick');
await (await fcp).setFiles(SP + '/media/entry-track.webm');
await page.waitForTimeout(1200);
ok('audio file loaded', (await page.locator('#fxNow').textContent()).includes('entry-track'));

await page.fill('#fxStart', '0:03');
await page.dispatchEvent('#fxStart', 'change');
await page.waitForTimeout(600);
const parked = await page.evaluate(() => fx.currentTime);
ok(`parks on the cue point when idle (got ${parked.toFixed(2)}s)`, Math.abs(parked - 3) < 0.35);

await page.click('#fxPlay');
await page.waitForTimeout(900);
const playing = await page.evaluate(() => ({ t: fx.currentTime, paused: fx.paused }));
ok('plays from the cue point, not from zero', !playing.paused && playing.t > 3);

await page.click('#fxStop');
await page.waitForTimeout(500);
const stopped = await page.evaluate(() => fx.currentTime);
ok(`stop returns to the cue point (got ${stopped.toFixed(2)}s)`, Math.abs(stopped - 3) < 0.35);

// fade-out must also return to the cue point, and restore the fader
await page.click('#fxPlay');
await page.waitForTimeout(500);
await page.evaluate(() => fadeFX(300));
await page.waitForTimeout(900);
const faded = await page.evaluate(() => ({ t: fx.currentTime, paused: fx.paused, vol: fx.volume }));
ok('fade-out stops the deck', faded.paused);
ok(`fade-out returns to the cue point (got ${faded.t.toFixed(2)}s)`, Math.abs(faded.t - 3) < 0.35);
ok('fade-out restores the fader level', Math.abs(faded.vol - 0.85) < 0.02);

// changing the cue point mid-playback must NOT yank the playhead
await page.click('#fxPlay');
await page.waitForTimeout(600);
await page.fill('#fxStart', '0:06');
await page.dispatchEvent('#fxStart', 'change');
await page.waitForTimeout(400);
const live = await page.evaluate(() => ({ t: fx.currentTime, paused: fx.paused }));
ok('editing the cue point while playing does not jump the playhead', !live.paused && live.t < 6);

console.log(`\n${pass} passed, ${fail} failed`);
console.log('--- errors ---\n' + (errs.length ? errs.join('\n') : '(none)'));
await browser.close();
process.exit(fail ? 1 : 0);
