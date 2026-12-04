import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {chromium} from 'playwright';

const source = await readFile('src/game.js', 'utf8');
const catalog = vm.runInNewContext('(' + source.match(/const catalog = ([\s\S]*?);\nlet locale/)[1] + ')');
assert.deepEqual(Object.keys(catalog.en).sort(), Object.keys(catalog.ru).sort());
for (const key of Object.keys(catalog.en)) {
  assert.deepEqual(String(catalog.en[key]).match(/\{\w+\}/g), String(catalog.ru[key]).match(/\{\w+\}/g), key);
}
execFileSync(process.execPath, ['scripts/build.mjs'], {stdio: 'inherit'});
const html = await readFile('dist/index.html');
const server = createServer((req, res) => {res.setHeader('content-type', 'text/html;charset=utf-8'); res.end(html)});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const executablePath = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const browser = await chromium.launch({executablePath, args: ['--no-sandbox']});
const errors = [];
async function state(page) {
  return JSON.parse(await page.evaluate(() => render_game_to_text()));
}
async function language(page, locale, touch) {
  if (touch) {
    await page.locator('#language').tap();
    await page.locator(`[data-locale="${locale}"]`).tap();
  } else {
    await page.locator('#language').focus();
    await page.keyboard.press('Enter');
    await page.locator(`[data-locale="${locale}"]`).click();
  }
}
async function move(page, direction, touch) {
  if (touch) await page.locator(direction > 0 ? '#up' : '#down').tap();
  else await page.keyboard.press(direction > 0 ? 'ArrowUp' : 'ArrowDown');
  await page.clock.runFor(450);
}
async function tapOrClick(page, selector, touch) {
  if (touch) await page.locator(selector).tap();
  else await page.locator(selector).click();
}
async function inspectLayout(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');
  const destinations = await page.locator('.tag .destination, .seat .destination, .cab-guest .destination').evaluateAll(nodes => nodes.map(node => {
    const box = node.getBoundingClientRect();
    const hotel = document.querySelector('#hotel').getBoundingClientRect();
    return {text: node.textContent, width: box.width, height: box.height, insideHotel: !node.closest('#hotel') || (box.top >= hotel.top && box.bottom <= hotel.bottom), numberSize: parseFloat(getComputedStyle(node.querySelector('b')).fontSize)};
  }));
  for (const destination of destinations) {
    assert(destination.width > 0 && destination.height > 0 && destination.insideHotel, JSON.stringify(destination));
    assert(destination.numberSize >= 21, 'destination number too small');
    assert(/^[0-4]/.test(destination.text), destination.text);
  }
}
try {
  for (const width of [1280, 360, 320]) {
    const touch = width < 600;
    const context = await browser.newContext({locale: 'ru-RU', viewport: {width, height: touch ? 800 : 900}, hasTouch: touch, isMobile: touch});
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.install();
    // Observe real oscillator scheduling without replacing the AudioContext.
    await page.addInitScript(() => {
      window.__tones = [];
      const original = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function() {
        const oscillator = original.call(this);
        const start = oscillator.start.bind(oscillator);
        oscillator.start = (...args) => {window.__tones.push(oscillator.frequency.value); return start(...args)};
        return oscillator;
      };
    });
    await page.goto(base);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal((await state(page)).mode, 'tutorial');
    assert.equal((await state(page)).audio.initialized, false);
    for (const selector of ['#sound', '#language', '#up', '#down']) assert((await page.locator(selector).boundingBox()).height >= 44);
    assert.equal(await page.locator('#row2').getAttribute('class'), 'row target');
    assert.match(await page.locator('#target2').innerText(), /◆/);
    await page.clock.fastForward(95000);
    assert.equal((await state(page)).seconds, 90);
    await inspectLayout(page);
    await language(page, 'ru', touch);
    await page.screenshot({path: `/tmp/ghost-ux-${width}-tutorial-ru.png`, fullPage: true, animations: 'disabled'});
    assert.equal(await page.locator('#down').isDisabled(), true);
    if (!touch) await move(page, -1, false);
    assert.equal((await state(page)).floor, 1);
    await move(page, 1, touch);
    let s = await state(page);
    assert.equal(s.mode, 'tutorial-complete');
    assert.equal(s.score, 1);
    assert.equal(s.seconds, 90);
    assert.equal(s.audio.lastCue, 'deliver');
    assert.equal(s.audio.state, 'running');
    assert((await page.evaluate(() => __tones)).includes(784), 'delivery arpeggio missing');
    await page.clock.fastForward(95000);
    assert.equal((await state(page)).seconds, 90);
    await language(page, 'en', touch);
    assert.match(await page.locator('#training-title').innerText(), /\+1/);
    assert.equal((await state(page)).score, 1);
    await tapOrClick(page, '#start-shift', touch);
    assert.equal((await state(page)).mode, 'ready');
    assert.equal((await state(page)).score, 0);
    await move(page, 1, touch);
    assert.equal((await state(page)).score, 1);
    assert.equal((await state(page)).audio.lastCue, 'board');
    assert.equal((await state(page)).riders[0].type, 'fire');
    await move(page, 1, touch);
    s = await state(page);
    assert.equal(s.riders.length, 2);
    assert.equal(s.audio.lastCue, 'conflict');
    assert.equal(await page.locator('#cab-status').isVisible(), true);
    assert.match(await page.locator('#cab-status-text').innerText(), /next stop/);
    assert.equal(await page.locator('.cab-warning').count(), 1);
    await language(page, 'ru', touch);
    assert.match(await page.locator('#cab-status-text').innerText(), /оба сбегут/);
    assert.deepEqual((await state(page)).riders, s.riders);
    await inspectLayout(page);
    await page.screenshot({path: `/tmp/ghost-ux-${width}-conflict-ru.png`, fullPage: true, animations: 'disabled'});
    await move(page, 1, touch);
    s = await state(page);
    assert.equal(s.riders.length, 0);
    assert.equal(s.queues[4].length, 2);
    assert.equal(s.audio.lastCue, 'flee');
    const tones = await page.evaluate(() => __tones);
    for (const frequency of [240, 200, 330, 440, 550, 523, 659, 784, 185, 196, 294, 220, 147]) assert(tones.includes(frequency), 'missing sound frequency ' + frequency);
    assert.match(await page.locator('#cab-status-text').innerText(), /по одному/);
    await inspectLayout(page);
    await page.screenshot({path: `/tmp/ghost-ux-${width}-fled-ru.png`, fullPage: true, animations: 'disabled'});
    await move(page, -1, touch);
    await move(page, 1, touch);
    assert.equal((await state(page)).riders.length, 1);
    assert.equal((await state(page)).riders[0].type, 'fire');
    // Muting silences already queued cues immediately and suppresses new ones.
    const cueCount = (await state(page)).audio.playedCues;
    const toneCount = await page.evaluate(() => __tones.length);
    await tapOrClick(page, '#sound', touch);
    assert.equal((await state(page)).audio.muted, true);
    await move(page, -1, touch);
    assert.equal((await state(page)).audio.playedCues, cueCount);
    assert.equal(await page.evaluate(() => __tones.length), toneCount);
    await page.clock.fastForward(91000);
    assert.equal((await state(page)).mode, 'ended');
    for (let i = 0; i < 3; i++) {
      await tapOrClick(page, '#restart', touch);
      assert.equal((await state(page)).mode, 'ready');
      assert.equal((await state(page)).score, 0);
      assert.equal((await state(page)).seconds, 90);
      assert.equal((await state(page)).audio.muted, true);
      if (i < 2) {await move(page, 1, touch); await page.clock.fastForward(91000)}
    }
    // Fresh page reopens practice. Skip is state-clean and preferences survive.
    await page.reload();
    assert.equal((await state(page)).mode, 'tutorial');
    assert.equal((await state(page)).audio.muted, true);
    assert.equal((await state(page)).audio.initialized, false);
    assert.equal(await page.locator('html').getAttribute('lang'), 'ru');
    await tapOrClick(page, '#skip', touch);
    assert.equal((await state(page)).mode, 'ready');
    assert.equal((await state(page)).seconds, 90);
    await move(page, 1, touch);
    assert.equal((await state(page)).score, 1);
    assert.equal((await state(page)).audio.initialized, false);
    await tapOrClick(page, '#sound', touch);
    await move(page, 1, touch);
    assert.equal((await state(page)).audio.lastCue, 'conflict');
    assert((await page.evaluate(() => __tones)).includes(185));
    await page.evaluate(() => localStorage.setItem('pg:ghost-lift:locale', 'invalid'));
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    await context.close();
    console.log(`PASS ${width}px: training/skip, full shift, targets, conflict/recovery, audio, locales, restart`);
  }
  // Notification replacement must not move touch targets, including when both
  // passengers flee and their occupied seats become empty.
  for (const width of [320, 360, 740]) {
    for (const locale of ['en', 'ru']) {
      const context = await browser.newContext({viewport: {width, height: width === 740 ? 360 : 800}, hasTouch: true, isMobile: true});
      const page = await context.newPage();
      await page.clock.install();
      await page.goto(base);
      await language(page, locale, true);
      await page.locator('#skip').tap();
      await page.locator('#up').scrollIntoViewIfNeeded();
      const boxes = async () => Promise.all(['#down', '#up'].map(selector => page.locator(selector).boundingBox()));
      const baseline = await boxes();
      for (const [stage, direction] of [['delivery', 1], ['conflict', 1], ['fled', 1], ['clear', -1]]) {
        const button = baseline[direction === 1 ? 1 : 0];
        await page.touchscreen.tap(button.x + button.width / 2, button.y + button.height / 2);
        await page.clock.runFor(450);
        const current = await boxes();
        for (let i = 0; i < 2; i++) {
          for (const key of ['x', 'y', 'width', 'height']) {
            assert(Math.abs(baseline[i][key] - current[i][key]) < .1, `${width} ${locale} ${stage} moved ${key}`);
          }
        }
        assert.equal((await state(page)).floor, {delivery: 2, conflict: 3, fled: 4, clear: 3}[stage]);
        assert.equal(await page.locator('#cab-status').isVisible(), stage === 'conflict' || stage === 'fled');
        if (await page.locator('#cab-status').isVisible()) {
          assert(await page.locator('#cab-status').evaluate(el => el.scrollHeight <= el.clientHeight), 'alert text clipped');
        }
      }
      console.log(`PASS stable touch targets ${width}px ${locale}: y=${baseline[0].y}, all alert transitions`);
      await context.close();
    }
  }
  const context = await browser.newContext({viewport: {width: 740, height: 360}, hasTouch: true, isMobile: true});
  const page = await context.newPage();
  await page.clock.install();
  await page.goto(base);
  await tapOrClick(page, '#skip', true);
  await move(page, 1, true);
  assert.equal((await state(page)).score, 1);
  await language(page, 'ru', true);
  await inspectLayout(page);
  await page.screenshot({path: '/tmp/ghost-ux-landscape.png', fullPage: true, animations: 'disabled'});
  await context.close();
  const blocked = await browser.newContext();
  await blocked.addInitScript(() => {Object.defineProperty(window, 'localStorage', {get() {throw Error('unavailable')}})});
  const blockedPage = await blocked.newPage();
  await blockedPage.goto(base);
  await language(blockedPage, 'ru', false);
  await blockedPage.locator('#sound').click();
  assert.equal((await state(blockedPage)).audio.muted, true);
  await blocked.close();
  assert.deepEqual(errors, []);
  console.log('PASS locale completeness, landscape touch, denied storage and no uncaught page errors');
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
