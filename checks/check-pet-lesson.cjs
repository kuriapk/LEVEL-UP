const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.argv[2] || "playwright");
const entry = pathToFileURL(resolve(process.argv[3] || "index.html")).href;

async function checkLesson() {
  const browser = await chromium.launch({executablePath: process.env.BROWSER_EXECUTABLE});
  try {
    const page = await browser.newPage({offline: true, viewport: {width: 375, height: 812}});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(entry);
    await page.getByRole("link", {name: "Начать"}).click();
    await page.locator("label.portrait-card").first().click();
    await page.getByRole("button", {name: "Выбрать"}).click();
    for (const count of [0, 1]) {
      await page.goto(entry + "#saved/skills");
      assert.equal(await page.locator('[data-action="lesson"]').count(), 0);
      await page.locator('[data-action="practice"]').click();
      await page.locator("#recipe-mark-ready").click();
      await page.locator('#dinner-confirm-form [type="submit"]').click();
      await page.locator("#dinner-ready").waitFor();
      assert.equal(await page.locator("#teach-ready").isVisible(), count === 1);
    }

    await page.locator("#teach-ready a").click();
    await page.locator('[data-action="lesson"]').click();
    await page.locator("#teach-listen").click();
    await page.waitForFunction(() => speakingTip?.clip === "teach-intro" && speakingTip.audio.currentTime > 0);
    await page.getByRole("button", {name: "Перейти к готовке"}).click();
    assert.match(await page.locator("#teach-answer").innerText(), /сверим продукты/);
    await page.locator("#teach-ingredients input").evaluateAll(inputs => {
      for (const input of inputs.filter(item => item.value !== "клубника")) input.click();
    });
    await page.locator('details[data-teach-hint] summary').last().click();
    const first = await page.locator("#teach-step-hint").innerText();
    await page.getByRole("radio", {name: first, exact: true}).check();
    await page.getByRole("button", {name: "Перейти к готовке"}).click();
    await page.locator("#cooking-guide").waitFor();
    await page.goto(entry + "#saved/skills");
    await page.reload();
    await page.getByRole("button", {name: "Продолжить урок"}).click();
    await page.locator("#cooking-guide").waitFor();
    assert.equal(await page.evaluate(() => dinnerProgress().xp), 20);
    while (await page.locator("#cooking-next").isVisible()) await page.locator("#cooking-next").click();
    await page.locator("#cooking-mark-ready").click();
    await page.locator('#dinner-confirm-form [type="submit"]').click();
    await page.locator("#dinner-ready").waitFor();
    assert.equal(await page.locator("#dinner-ready-portrait.wears-apron").count(), 1);
    assert.match(await page.locator("#dinner-ready-badges").innerText(), /Первый фартук/);
    assert.equal(await page.evaluate(() => dinnerProgress().history.at(-1).lessonHints), 1);
    await page.locator("#share-earned-badge").click();
    const apron = page.getByRole("checkbox", {name: "Первый фартук"});
    assert.ok(await apron.isChecked());
    await page.waitForFunction(() => !document.querySelector("[data-card-copy]").disabled);
    const cardIncludesApron = () => page.locator(".achievement-link-manual").evaluate(input =>
      atob(input.value.split(";base64,")[1]).includes("data:image/webp"));
    assert.ok(await cardIncludesApron());
    await apron.uncheck();
    assert.equal(await cardIncludesApron(), false);
    await page.keyboard.press("Escape");
    await page.reload();
    assert.equal(await page.evaluate(() => dinnerProgress().xp), 30);
    await page.goto(entry + "#character");
    assert.equal(await page.locator("#chosen-portrait.wears-apron").count(), 1);
    await page.goto(entry + "#saved/skills");
    assert.match(await page.locator("#teach-book-list").innerText(), /Могу приготовить «Гречка с овощами»/);
    const related = page.getByRole("button", {name: /Попробовать похожее блюдо/});
    const id = await related.getAttribute("data-recipe");
    assert.notEqual(id, "buckwheat-vegetables");
    await related.click();
    await page.locator("#recipe-detail").waitFor();
    assert.ok(page.url().includes(id));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
checkLesson().then(() => console.log("Pet lesson unlock, recall, optional help, resume, apron, cookbook and follow-up passed."))
  .catch(error => { console.error(error); process.exitCode = 1; });
