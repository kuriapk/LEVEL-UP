const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(process.argv[2] || 'playwright');

async function check() {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE,
    headless: true
  });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 800 }, offline: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(resolve('demos/dumbbell-row/level-up-dumbbell-row-preview.html')).href);
    await page.waitForFunction(() => document.querySelector('#cue').textContent.includes('свободно'));
    const pixels = () => page.locator('canvas').evaluate(canvas => canvas.toDataURL());
    const start = await pixels();
    await page.getByRole('button', { name: 'Середина подъёма' }).click();
    const middle = await pixels();
    assert.notEqual(middle, start);
    await page.getByRole('button', { name: 'Верхняя точка' }).click();
    const top = await pixels();
    assert.notEqual(top, middle);
    await page.getByRole('button', { name: 'Продолжить' }).click();
    await page.waitForFunction(expected => document.querySelector('canvas').toDataURL() !== expected, top);
    await page.getByRole('button', { name: 'Пауза' }).click();
    const paused = await pixels();
    await page.waitForTimeout(150);
    assert.equal(await pixels(), paused);
    await page.getByRole('button', { name: 'Исходное положение' }).click();
    assert.equal(await pixels(), start);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
    const downloadEvent = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Скачать GIF' }).click();
    const download = await downloadEvent;
    assert.equal(download.suggestedFilename(), 'level-up-dumbbell-row.gif');
    assert.equal(await download.failure(), null);
    assert.deepEqual(errors, []);
    console.log('Offline playback, pause, all phases, 375px layout, GIF download: passed');
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
