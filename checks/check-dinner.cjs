const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.argv[2] || 'playwright');

const browserPath = process.env.BROWSER_EXECUTABLE;
const source = pathToFileURL(resolve(process.argv[3] || 'index.html')).href;
const progressKey = 'level-up-next.progress.v1';
const recipeId = 'buckwheat-vegetables';
const recipeTitle = 'Гречка с овощами';

async function selectHero(page) {
  await page.getByRole('link', { name: 'Начать' }).click();
  await page.locator('label.portrait-card').first().click();
  await page.getByRole('button', { name: 'Выбрать' }).click();
  await page.locator('#character').waitFor();
}

async function applyConditions(page, { budget, pantry = 'гречка, овощи, масло' }) {
  await page.locator('#dinner').waitFor();
  await page.locator('#dinner-minutes').fill('20');
  await page.locator('#dinner-pantry').fill(pantry);
  await page.getByRole('checkbox', { name: 'Плита' }).check();
  await page.locator('#dinner-budget').fill(budget);
  await page.getByRole('button', { name: 'Найти блюдо' }).click();
  await page.locator('#dinner-result').waitFor();
}

async function getProgress(page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)) ?? { xp: 0, history: [] }, progressKey);
}

async function expectXp(page, xp, meals) {
  const progress = await getProgress(page);
  assert.equal(progress.xp, xp);
  assert.equal(progress.history.filter(entry => entry.recipeId === recipeId).length, meals);
}

async function confirmRecipe(page, buttonSelector) {
  await page.locator(buttonSelector).click();
  await page.getByRole('button', { name: 'Да, блюдо готово' }).click();
  await page.locator('#dinner-ready').waitFor();
}

async function checkMainFlow(browser) {
  const context = await browser.newContext({
    offline: true,
    viewport: { width: 375, height: 820 },
    timezoneId: 'Europe/Moscow',
  });
  const page = await context.newPage();
  const failures = [];
  const externalRequests = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) externalRequests.push(request.url());
  });
  await page.clock.setFixedTime(new Date('2026-11-29T09:00:00+03:00'));
  await page.goto(source);
  await selectHero(page);
  assert.equal(await page.locator('#meal-link-text').innerText(), 'Подобрать завтрак');
  await page.locator('#evening-meal-link').click();
  assert.equal(await page.locator('#meal-title-text').innerText(), 'Подобрать ужин');

  await applyConditions(page, { budget: '0' });
  await page.getByRole('heading', { name: 'Подходящих блюд нет' }).waitFor();
  assert.match(await page.locator('#match-suggestion').innerText(), /бюджет/i);
  await page.getByRole('link', { name: 'Изменить условия' }).click();
  await page.waitForURL(url => url.hash === '#dinner/evening');

  await applyConditions(page, { budget: '70,00' });
  const best = page.locator('#dish-grid a').first();
  assert.equal(await best.locator('strong').innerText(), recipeTitle);
  assert.match(await best.innerText(), /20 мин.*67 ₽ за порцию.*Плита/);
  assert.match(await best.innerText(), /Все продукты есть по списку/);
  await page.waitForFunction(() => document.querySelector('#dish-grid img')?.naturalWidth > 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  await page.clock.setFixedTime(new Date('2026-11-29T19:00:00+03:00'));
  await page.reload();
  assert.equal(await best.locator('strong').innerText(), recipeTitle);
  await best.click();
  await page.locator('#recipe-detail').waitFor();
  assert.match(await page.locator('#recipe-pantry').innerText(), /Все продукты есть/);
  const recipeUrl = page.url();
  await page.reload();
  await page.locator('#recipe-cook').click();
  await page.locator('#cooking-next').click();
  await page.waitForURL(url => /^#cook\/[^/]+\/2\//.test(url.hash));
  await page.waitForFunction(key => Object.keys(JSON.parse(localStorage.getItem(key)).pending).length > 0, progressKey);
  const otherTab = await context.newPage();
  await otherTab.goto(`${source}#dinner/evening`);
  await applyConditions(otherTab, { budget: '0' });
  await otherTab.getByRole('heading', { name: 'Подходящих блюд нет' }).waitFor();
  await otherTab.close();
  await page.reload();
  assert.match(await page.locator('#cooking-step-title').innerText(), /Шаг 2 из/);
  const frame = page.locator('.cooking-frames');
  assert.equal(await frame.evaluate(node => getComputedStyle(node).animationPlayState), 'running');
  await page.locator('#cooking-motion').click();
  assert.equal(await frame.evaluate(node => getComputedStyle(node).animationPlayState), 'paused');
  for (const step of [3, 4]) {
    await page.locator('#cooking-next').click();
    await page.getByRole('heading', { name: new RegExp(`^Шаг ${step} из`) }).waitFor();
  }
  await page.locator('#cooking-mark-ready').click();
  await page.getByRole('button', { name: 'Продолжить готовить' }).click();
  await expectXp(page, 0, 0);
  await confirmRecipe(page, '#cooking-mark-ready');
  await expectXp(page, 10, 1);
  await page.locator('#dinner-ready-save').click();
  await page.getByRole('status').filter({ hasText: 'В проверенных' }).waitFor();
  await page.locator('#dinner-ready a[href="#character"]').click();
  await page.locator('#character a[href="#saved"]').click();
  await page.reload();
  const startRepeat = page.getByRole('button', { name: `Повторить «${recipeTitle}»` });
  await startRepeat.click();
  await page.waitForURL(url => /^#recipe\/[^/]+\/repeat-/.test(url.hash));
  await confirmRecipe(page, '#recipe-mark-ready');
  await expectXp(page, 20, 2);

  await page.goto(recipeUrl);
  await page.getByRole('button', { name: 'Отметка о готовке' }).click();
  await page.locator('#dinner-ready').waitFor();
  await expectXp(page, 20, 2);

  await page.locator('#dinner-ready a[href="#character"]').click();
  await page.getByRole('link', { name: 'Подобрать ужин' }).click();
  await applyConditions(page, { budget: '70' });
  await best.click();
  assert.notEqual(page.url(), recipeUrl);
  await confirmRecipe(page, '#recipe-mark-ready');
  await expectXp(page, 30, 3);
  await page.locator('#dinner-ready a[href="#character"]').click();
  await page.locator('#character a[href="#progress"]').click();
  await page.reload();
  assert.equal(await page.locator('#progress-xp').innerText(), '30 XP');
  assert.equal(await page.locator('#progress-cooked').innerText(), '3');
  assert.deepEqual(externalRequests, []);
  assert.deepEqual(failures, []);
  await context.close();
}

async function checkOldSave(browser) {
  const context = await browser.newContext({ offline: true });
  const page = await context.newPage();
  await page.goto(source);
  await page.evaluate(({ key, id }) => {
    localStorage.setItem('level-up-next.portrait.v1', 'sweater');
    localStorage.setItem('level-up-next.dinner.v1', JSON.stringify({
      minutes: 20, pantry: 'гречка', tools: ['stove'], noHeat: false, budget: 70,
    }));
    const entry = { id, recipeId: id, tools: ['stove'], xp: 10, completedAt: '2026-11-28T08:00:00.000Z' };
    localStorage.setItem(key, JSON.stringify({ xp: 10, history: [entry], pending: {}, savedRecipes: {} }));
  }, { key: progressKey, id: recipeId });
  await page.reload();
  await page.goto(`${source}#recipe/${recipeId}`);
  await page.getByRole('button', { name: 'Отметка о готовке' }).click();
  await page.locator('#dinner-ready').waitFor();
  await expectXp(page, 10, 1);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: browserPath });
  try {
    await checkMainFlow(browser);
    await checkOldSave(browser);
    console.log('Offline dinner flow, 375px, limits, steps, pause, cancellation, XP, repeat, concurrent search, reload and legacy save: passed.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
