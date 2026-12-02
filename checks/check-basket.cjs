const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.argv[2] || "playwright");

async function checkBasket() {
  const browser = await chromium.launch({executablePath: process.env.BROWSER_EXECUTABLE});
  try {
    const page = await browser.newPage({offline: true, viewport: {width: 375, height: 812}});
    const entry = pathToFileURL(resolve(process.argv[3] || "index.html")).href;
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(entry);
    await page.getByRole("link", {name: "Начать"}).click();
    await page.locator("label.portrait-card").first().click();
    await page.getByRole("button", {name: "Выбрать"}).click();
    await page.locator('#character a[href="#basket"]').click();
    const submit = page.getByRole("button", {name: "Подобрать два ужина"});
    const total = page.locator("#basket-total");
    const budget = page.locator("#basket-budget");
    await total.waitFor({timeout: 3000}).catch(reason => { throw new Error(errors.join("\n") || reason.message); });
    assert.match(await total.innerText(), /392,96/);
    assert.match(await page.locator("#basket-items").innerText(), /1-й ужин — 150 г · 2-й ужин — 150 г · останется в упаковках — 100 г/);
    await budget.fill("392.95"); await submit.click();
    assert.match(await page.locator("#basket-status").innerText(), /не хватает 0,01/);
    assert.ok(await total.isHidden());
    await budget.fill("392.96"); await submit.click(); await total.waitFor();
    assert.match(await total.innerText(), /392,96/);
    await budget.fill("700"); await submit.click();
    assert.equal(await page.locator("#basket-pair option").count(), 3);
    await page.locator("#basket-pair").selectOption("1");
    assert.match(await total.innerText(), /694,92/);
    assert.match(await page.locator("#basket-items").innerText(), /2 × 250 г · 187,98 ₽/);
    assert.match(await page.locator("#basket-items").innerText(), /2-й ужин — 120 г · останется в упаковках — 230 г/);
    await page.locator("#basket-pair").selectOption("2");
    assert.match(await total.innerText(), /627,93/);
    await page.locator("#basket-evenings button").last().click();
    await page.locator("#recipe-detail").waitFor();
    assert.match(await page.locator("#recipe-title").innerText(), /Макароны с сыром/);
    const attemptHash = new URL(page.url()).hash;
    await page.reload(); await page.locator("#recipe-back").click();
    await page.locator("#basket-pair").waitFor();
    assert.equal(await page.locator("#basket-pair").inputValue(), "2");
    await page.locator("#basket-evenings button").last().click();
    await page.locator("#recipe-detail").waitFor();
    assert.equal(new URL(page.url()).hash, attemptHash);
    await page.locator("#recipe-back").click();
    await total.waitFor();
    const feedback = page.locator("#basket-followup");
    assert.ok(await feedback.isHidden());
    async function finishEvening(index) {
      await page.locator("#basket-evenings button").nth(index).click();
      await page.locator("#recipe-cook").click();
      await page.locator("#cooking-guide").waitFor();
      const count = Number((await page.locator("#cooking-step-title").innerText()).match(/из (\d+)/)[1]);
      for (let step = 2; step <= count; step++) {
        await page.locator("#cooking-next").click();
        await page.getByRole("heading", {name: new RegExp(`^Шаг ${step} из`)}).waitFor();
      }
      await page.locator("#cooking-mark-ready").click();
      await page.locator("#dinner-confirm-form button[type=submit]").click();
      await page.locator("#dinner-ready").waitFor();
      await page.goto(entry + "#basket");
    }
    await finishEvening(0);
    assert.ok(await feedback.isHidden());
    await finishEvening(1);
    await feedback.waitFor();
    const yes = feedback.getByRole("radio", {name: "Да", exact: true});
    const no = feedback.getByRole("radio", {name: "Нет", exact: true});
    const secondId = attemptHash.split("/").at(-1);
    await yes.check();
    await page.waitForFunction(id => dinnerProgress().history.find(e => e.id === id)?.basketExtraPurchase === true, secondId);
    await page.reload();
    assert.ok(await yes.isChecked());
    await no.check();
    await page.waitForFunction(id => dinnerProgress().history.find(e => e.id === id)?.basketExtraPurchase === false, secondId);
    await page.reload();
    assert.ok(await no.isChecked());
    await page.getByRole("button", {name:"Запланировать эти ужины заново"}).click();
    assert.ok(await feedback.isHidden());
    assert.equal(await page.evaluate(() => dinnerProgress().xp), 20);
    await page.getByRole("checkbox", { name: "Плита", exact: true }).uncheck();
    await submit.click();
    assert.ok(await total.isHidden());
    assert.match(await page.locator("#basket-status").innerText(), /техника/);
    await page.getByRole("checkbox", { name: "Плита", exact: true }).check();
    await page.locator("#basket details summary").click();
    for (const checkbox of await page.locator('#basket-pantry input').all()) await checkbox.check();
    await budget.fill("0"); await submit.click();
    assert.match(await total.innerText(), /· 0 ₽/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),375);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}

checkBasket().then(() => console.log("Three offline basket totals, boundaries, leftovers, equipment, pantry, two-night links, post-dinner feedback and reload passed."))
  .catch(error => { console.error(error); process.exitCode = 1; });
