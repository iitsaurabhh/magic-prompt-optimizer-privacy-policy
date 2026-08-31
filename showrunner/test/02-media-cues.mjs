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
await page.reload();
await page.waitForTimeout(800);
const ok = (n, c) => console.log(`${c ? 'PASS' : 'FAIL'}  ${n}`);

// add an image cue via the real file-chooser flow
let fc = page.waitForEvent('filechooser');
await page.click('[data-add="image"]');
await (await fc).setFiles(SP + '/media/slide-one.png');
await page.waitForTimeout(400);
ok('image cue added', (await page.locator('.cue').count()) === 1);
ok('image cue auto-named from filename',
   (await page.locator('.cue .name').first().textContent()).trim() === 'slide-one');
ok('preview renders the image', (await page.locator('#pvScreen img').count()) === 1);

// add a video cue
fc = page.waitForEvent('filechooser');
await page.click('[data-add="video"]');
await (await fc).setFiles(SP + '/media/entry-video.webm');
await page.waitForTimeout(600);
ok('video cue added', (await page.locator('.cue').count()) === 2);
ok('video cue defaults to DUCK', (await page.locator('.cue').nth(1).locator('.tag.duck').count()) === 1);
ok('preview parks on a frame, paused',
   await page.locator('#pvScreen video').evaluate(v => v.paused));

// open output, take the image
const [out] = await Promise.all([ctx.waitForEvent('page'), page.click('#openOutBtn')]);
await out.waitForLoadState('domcontentloaded');
await page.waitForTimeout(400);

await page.click('.cue[data-i="0"]');
await page.click('#goBtn');
await page.waitForTimeout(400);
ok('output displays the image',
   (await out.locator('#img').evaluate(e => getComputedStyle(e).display)) === 'block');
ok('output video hidden during image cue',
   (await out.locator('#vid').evaluate(e => getComputedStyle(e).display)) === 'none');

// take the video
await page.click('.cue[data-i="1"]');
await page.click('#goBtn');
await page.waitForTimeout(1500);
ok('output video visible',
   (await out.locator('#vid').evaluate(e => getComputedStyle(e).display)) === 'block');
ok('output image hidden during video cue',
   (await out.locator('#img').evaluate(e => getComputedStyle(e).display)) === 'none');
ok('output video is PLAYING', await out.locator('#vid').evaluate(v => !v.paused && v.currentTime > 0));
ok('output video is NOT muted (audio goes to the house)',
   await out.locator('#vid').evaluate(v => !v.muted));
ok('control-room mirror IS muted (no double audio)',
   await page.locator('#pgScreen video').evaluate(v => v.muted));
ok('mirror tracks the projector playhead', await page.evaluate(async () => {
     const m = document.querySelector('#pgScreen video');
     return m && m.currentTime > 0;
   }));

// switching away must stop the video's audio
await page.click('.cue[data-i="0"]');
await page.click('#goBtn');
await page.waitForTimeout(500);
ok('switching cue stops the previous video',
   await out.locator('#vid').evaluate(v => v.paused && !v.getAttribute('src')));

// clear program => black stage
await page.click('#pgClearBtn');
await page.waitForTimeout(300);
ok('Clear Program blanks the output',
   await out.evaluate(() => {
     const d = getComputedStyle(document.getElementById('img')).display;
     const t = getComputedStyle(document.getElementById('txt')).display;
     const v = getComputedStyle(document.getElementById('vid')).display;
     return d === 'none' && t === 'none' && v === 'none';
   }));

// reorder + delete
await page.click('.cue[data-i="0"]');
await page.click('#downBtn');
await page.waitForTimeout(200);
ok('reorder moved the cue', (await page.locator('.cue .name').first().textContent()).trim() === 'entry-video');
await page.click('#delBtn');
await page.waitForTimeout(200);
ok('delete removed a cue', (await page.locator('.cue').count()) === 1);

await page.screenshot({ path: SP + '/control.png', fullPage: false });
await out.setViewportSize({ width: 900, height: 506 });
console.log('\n--- errors ---\n' + (errs.length ? errs.join('\n') : '(none)'));
await browser.close();
