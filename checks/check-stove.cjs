const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.argv[2] || "playwright");
const entry = pathToFileURL(resolve(process.argv[3] || "index.html")).href;

async function checkStove() {
  const browser = await chromium.launch({executablePath: process.env.BROWSER_EXECUTABLE});
  try {
    const page = await browser.newPage({offline: true, viewport: {width: 320, height: 800}});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(entry);
    await page.getByRole("link", {name: "Начать"}).click();
    await page.locator("label.portrait-card").first().click();
    await page.getByRole("button", {name: "Выбрать"}).click();
    await page.locator("#character a[href='#stove']").click();
    const field = name => page.locator(`#stove-form [name=${name}]`);
    const card = name => page.locator(".stove-card").filter({has: page.getByRole("heading", {name})});
    const eggs = card("Яичница с помидорами");
    const rice = card("Рис с морковью и зелёным горошком");
    await field("start").fill("19:00");
    await field("deadline").fill("19:14");
    await field("total").fill("15");
    await field("nextDay").uncheck();
    assert.ok(await eggs.isVisible());
    await field("deadline").fill("19:13");
    assert.equal(await eggs.count(), 0);
    await field("deadline").fill("19:14");
    await field("total").fill("14");
    assert.equal(await eggs.count(), 0);
    await field("total").fill("40");
    await field("deadline").fill("19:40");
    assert.equal(await page.locator(".stove-card").count(), 5);
    assert.match(await rice.innerText(), /На плите · 30 мин/);
    await field("wait").fill("5");
    await field("deadline").fill("19:15");
    await field("total").fill("16");
    assert.match(await eggs.innerText(), /19:05–19:15/);
    await eggs.getByRole("button").click();
    await page.locator("#recipe-detail").waitFor();
    assert.equal(await page.locator("#recipe-title").innerText(), "Яичница с помидорами");
    assert.equal(await page.locator("#recipe-tools").innerText(), "Плита");
    const route = page.url();
    await page.reload();
    await page.locator("#recipe-cook").click();
    await page.locator("#cooking-guide").waitFor();
    await page.goto(route);
    await page.locator("#recipe-back").click();
    await page.locator("#stove").waitFor();
    assert.equal(await field("wait").inputValue(), "5");
    assert.equal(await field("deadline").inputValue(), "19:15");
    await field("start").fill("23:55");
    await field("deadline").fill("00:09");
    await field("wait").fill("0");
    await field("total").fill("15");
    await field("nextDay").uncheck();
    assert.equal(await page.locator(".stove-card").count(), 0);
    await field("nextDay").check();
    assert.match(await eggs.innerText(), /00:09 \(\+1 день\)/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}

checkStove().then(() => console.log("Offline stove planner: queue, total and burner deadlines, midnight, mobile and cooking passed."))
  .catch(error => { console.error(error); process.exitCode = 1; });
