const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.argv[2] || "playwright");
const entry = pathToFileURL(resolve(process.argv[3] || "index.html")).href;

async function checkNote(page) {
  await page.locator("#door-open").click();
  assert.ok(await page.locator("#door-reflection").isHidden());
  await page.locator("#door-date").fill("2026-12-01");
  await page.locator("#door-cue").fill("поставлю рюкзак");
  await page.locator("#door-step").fill("разложу коврик");
  await page.locator("#door-prep").fill("положить форму на стул");
  await page.locator("#door-prepared").check();
  await page.locator("#door-place").selectOption("outdoor");
  await page.locator("#door-target").selectOption("none-start");
  await page.locator('#door-form [type="submit"]').click();
  await page.locator("#door-pinned").waitFor();
  assert.match(await page.locator("#door-preview").innerText(), /разложу коврик.*Уже подготовлено.*форму/);
  await page.reload();
  await page.locator("#door-launch").click();
  await page.locator("#workout-session-title").waitFor();
  assert.match(new URL(page.url()).hash,/^#workout\/none-start\/outdoor\//);
  await page.goBack();
  await page.locator("#door-read").click();
  await page.locator("#door-response").selectOption("yes");
  await page.locator('#door-form [type="submit"]').click();
  await page.locator("#door-dialog").waitFor({state:"hidden"});
  await page.reload();
  await page.locator("#door-read").click();
  assert.equal(await page.locator("#door-response").inputValue(), "yes");
  await page.locator("#door-kind").selectOption("meal");
  await page.locator("#door-target").selectOption("buckwheat-vegetables");
  assert.ok(await page.locator("#door-place-label").isHidden());
  await page.locator("#door-step").fill("достану гречку");
  assert.equal(await page.locator("#door-response").inputValue(), "");
  await page.locator('#door-form [type="submit"]').click();
  await page.locator("#door-launch").click();
  await page.locator("#recipe-detail").waitFor();
  assert.match(new URL(page.url()).hash,/^#recipe\/buckwheat-vegetables\/door-/);
  assert.equal(await page.locator("#recipe-title").innerText(), "Гречка с овощами");
}

async function checkInvite(page) {
  await page.locator("#invite-open").click();
  assert.match(await page.locator("#invite-servings").innerText(),/2 порции/);
  assert.match(await page.locator("#invite-food").innerText(),/гречка · 150 г/);
  await page.locator("#invite-time").fill("2026-12-02T18:45");
  await page.locator("#invite-food select").nth(0).selectOption("guest");
  await page.locator("#invite-food select").nth(1).selectOption("host");
  await page.locator("#invite-host-role").fill("Ставлю сковороду");
  await page.locator("#invite-guest-role").fill("Отмерь крупу <i>по рецепту</i>");
  await page.locator('#invite-form [type="submit"]').click();
  await page.locator("#invite-result").waitFor();
  assert.ok(await page.locator("#invite-outcomes").isHidden());
  const copy = await page.locator("#invite-text").innerText();
  assert.match(copy,/У меня есть: замороженные овощи/);
  assert.match(copy,/Захвати с собой: гречка — 150 г/);
  assert.match(copy,/замороженные овощи — 300 г/);
  assert.match(copy,/2 порции/);
  assert.match(copy,/2 декабря 2026.*18:45/);
  await page.locator("#invite-copy").click();
  await page.waitForFunction(text => window.copied === text, copy);
  await page.evaluate(() => { window.rejectCopy = true; });
  await page.locator("#invite-link").click();
  const manual = page.locator("#invite-manual");
  await manual.waitFor();
  const url = await manual.inputValue();
  assert.equal(await manual.evaluate(el => el.selectionEnd - el.selectionStart), url.length);
  assert.equal(new URL(url).origin, "https://itty.bitty.site");
  const html = Buffer.from(url.slice(url.indexOf(";base64,") + 8), "base64").toString("utf8");
  assert.match(html, /Ставлю сковороду/);
  assert.match(html, /&lt;i&gt;по рецепту&lt;\/i&gt;/);
  assert.doesNotMatch(html, /door-|level-up-next|<script/);
  await page.locator("#invite-edit").click();
  await page.locator("#invite-time").fill("2026-11-30T18:45");
  await page.locator('#invite-form [type="submit"]').click();
  await page.locator('#invite-outcomes [value="together"]').click();
  await page.getByText("Итог сохранён.", {exact:true}).waitFor();
  await page.locator("#invite-result [data-plan-close]").click();
  await page.locator("#recipe-back").click();
  await page.locator("#invite-room").waitFor();
  assert.match(await page.locator("#invite-count").innerText(), /приглашений — 1.*вместе — 1/);
  await page.reload();
  await page.locator("#invite-list button").click();
  assert.equal(await page.locator('#invite-outcomes [value="together"]').getAttribute("aria-pressed"), "true");
  await page.locator("#invite-result [data-plan-close]").click();
  await page.locator("#door-read").click();
  await page.locator("#door-remove").click();
  await page.locator("#door-pinned").waitFor({state:"hidden"});
  await page.reload();
  assert.ok(await page.locator("#door-pinned").isHidden());
  assert.equal(await page.locator("#invite-list button").count(), 1);
  return url;
}

async function checkRecipient(browser, url) {
  const page = await browser.newPage({
    viewport: {width:375, height:812},
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36",
  });
  await page.goto(url, {waitUntil:"commit", timeout:30000});
  const frame = page.frameLocator("#iframe");
  await frame.getByRole("heading", {name:"Готовим вместе · Гречка с овощами"}).waitFor({timeout:40000});
  assert.match(await frame.locator("article").innerText(), /Захвати с собой: гречка — 150 г/);
  assert.match(await frame.locator("article").innerText(), /2 порции/);
  assert.match(await frame.locator("article").innerText(), /18:45/);
  assert.match(await frame.locator("article").innerText(), /Отмерь крупу <i>по рецепту<\/i>/);
  assert.equal(await frame.locator("article i").count(),0);
}

async function checkPlans() {
  const browser = await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
  try {
    const page = await browser.newPage({offline:true, timezoneId:"Europe/Moscow", viewport:{width:375, height:812}});
    await page.clock.setFixedTime(new Date("2026-12-01T18:00:00+03:00"));
    await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {value: {
      writeText: async text => {
        if (window.rejectCopy) throw new DOMException("Clipboard denied","NotAllowedError");
        window.copied = text;
      },
    }}));
    const errors = [], http = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", r => { if (/^https?:/.test(r.url())) http.push(r.url()); });
    await page.goto(entry);
    await page.getByRole("link", {name:"Начать"}).click();
    await page.locator("label.portrait-card").first().click();
    await page.getByRole("button", {name:"Выбрать"}).click();
    assert.deepEqual(await page.evaluate(() => [
      quantityForInvite("¼ шт.", 1), quantityForInvite("1½ ст. л.", 1),
      quantityForInvite("1/4 шт.", 1), quantityForInvite("по вкусу", 1),
      quantityForInvite("1 800 г", 1).replace(/\s/g,""), quantityForInvite("200 г", 3),
      invitePortionNote({servings:3}),
    ]), ["0,5 шт.", "3 ст. л.", "0,5 шт.", "по вкусу", "3600г", "200 г", "Порций по рецепту — 3."]);
    await checkNote(page);
    const url = await checkInvite(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    assert.deepEqual(http, []);
    if (process.argv.includes("--live")) await checkRecipient(browser, url);
  } finally { await browser.close(); }
}

checkPlans().then(() => console.log("Door note, two launch targets, invitations, copy fallback, outcomes and reload passed."))
  .catch(error => { console.error(error); process.exitCode = 1; });
