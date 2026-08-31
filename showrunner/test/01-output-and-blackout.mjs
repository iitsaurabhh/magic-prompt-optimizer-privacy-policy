import { chromium } from 'playwright';

const errs = [];
const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });

await page.goto('http://127.0.0.1:8099/index.html');
await page.waitForTimeout(1200);

const ok = (name, cond) => console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);

// 1. empty state
ok('empty cue list renders', (await page.locator('#cueList .empty').count()) === 1);
ok('program shows black placeholder', (await page.locator('#pgScreen .ph').textContent()).includes('black'));

// 2. add a text cue through the real modal flow
await page.click('[data-add="text"]');
await page.waitForSelector('#cTitle');
await page.fill('#cName', 'Welcome');
await page.fill('#cTitle', 'Tonight');
await page.fill('#cSub', 'Doors 8pm');
await page.click('#cSave');
await page.waitForTimeout(200);
ok('cue added to list', (await page.locator('.cue').count()) === 1);
ok('cue is in preview', (await page.locator('.cue.preview').count()) === 1);
ok('preview panel shows headline', (await page.locator('#pvScreen .t1').textContent()) === 'Tonight');

// 3. add a black cue too, so we can test navigation
await page.click('[data-add="black"]');
await page.waitForTimeout(150);
ok('two cues now', (await page.locator('.cue').count()) === 2);

// 4. open the output window
const [out] = await Promise.all([ ctx.waitForEvent('page'), page.click('#openOutBtn') ]);
await out.waitForLoadState('domcontentloaded');
await page.waitForTimeout(500);
ok('output window opened', !!out);
ok('output has stage', (await out.locator('#stage').count()) === 1);
ok('control shows Output live', (await page.locator('#outText').textContent()) === 'Output live');

// 5. take cue 1 to program
await page.click('.cue[data-i="0"]');
await page.click('#goBtn');
await page.waitForTimeout(400);
ok('program index set', (await page.locator('.cue.program').count()) === 1);
ok('output shows text slide', (await out.locator('#txt').evaluate(e => getComputedStyle(e).display)) === 'block');
ok('output headline correct', (await out.locator('#txt .t1').textContent()) === 'Tonight');
ok('program mirror shows headline', (await page.locator('#pgScreen .t1').textContent()) === 'Tonight');

// 6. blackout
await page.click('#blackoutBtn');
await page.waitForTimeout(400);
ok('blackout opacity = 1', (await out.locator('#black').evaluate(e => getComputedStyle(e).opacity)) === '1');
ok('blackout button armed', await page.locator('#blackoutBtn').evaluate(e => e.classList.contains('armed')));
ok('output content still loaded under black',
   (await out.locator('#txt .t1').textContent()) === 'Tonight');

// 7. operator can browse cues while blacked out, audience unaffected
await page.keyboard.press('ArrowDown');
await page.waitForTimeout(200);
ok('preview moved while blacked out', (await page.locator('.cue.preview').getAttribute('data-i')) === '1');
ok('program unchanged while browsing', (await page.locator('.cue.program').getAttribute('data-i')) === '0');

// 8. B key toggles blackout off
await page.keyboard.press('b');
await page.waitForTimeout(400);
ok('B key cleared blackout', (await out.locator('#black').evaluate(e => getComputedStyle(e).opacity)) === '0');

// 9. keys forwarded from the output window
await out.keyboard.press('b');
await page.waitForTimeout(400);
ok('key forwarded from output window re-armed blackout',
   (await out.locator('#black').evaluate(e => getComputedStyle(e).opacity)) === '1');

// 10. GO reveals output again
await page.click('#goBtn');
await page.waitForTimeout(400);
ok('GO auto-clears blackout', (await out.locator('#black').evaluate(e => getComputedStyle(e).opacity)) === '0');
ok('black cue blanks the stage', (await out.locator('#txt').evaluate(e => getComputedStyle(e).display)) === 'none');

// 11. persistence round-trip
const json = await page.evaluate(() => localStorage.getItem('showrunner.show'));
ok('show persisted to localStorage', !!json && JSON.parse(json).cues.length === 2);

console.log('\n--- console/page errors ---');
console.log(errs.length ? errs.join('\n') : '(none)');
await browser.close();
