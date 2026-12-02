const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.argv[2] || "playwright");

const entry = pathToFileURL(resolve(process.argv[3] || "index.html")).href;

async function checkRoom() {
  const browser = await chromium.launch({executablePath: process.env.BROWSER_EXECUTABLE});
  try {
    const page = await browser.newPage({offline: true, viewport: {width: 320, height: 800}});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(entry);
    await page.getByRole("link", {name: "Начать"}).click();
    await page.locator("label.portrait-card").first().click();
    await page.getByRole("button", {name: "Выбрать"}).click();
    await page.locator("#room-pet").waitFor();

    const tip = await page.locator("#daily-tip").innerText();
    await page.locator("#room-pet").click();
    assert.notEqual(await page.locator("#daily-tip").innerText(), tip);
    const scene = await page.locator(".room-scene").boundingBox();
    for (const link of await page.locator(".room-scene a").all()) {
      const bounds = await link.boundingBox();
      assert.ok(bounds.x >= scene.x && bounds.x + bounds.width <= scene.x + scene.width);
    }

    await page.locator(".room-calendar").click();
    await page.locator("#weekly-goal").selectOption("2");
    await page.waitForFunction(() => !document.querySelector("#weekly-goal").disabled);
    await page.reload();
    assert.equal(await page.locator("#weekly-goal").inputValue(), "2");
    await page.goto(entry);
    await page.getByRole("heading", {name: "Моя комната."}).waitFor();
    await page.locator(".room-easy").click();
    await page.getByRole("heading", {name: /Лёгкий вечер/}).waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

checkRoom().then(() => console.log("Offline room, returning hero, weekly goal and easy dinner passed."))
  .catch(error => { console.error(error); process.exitCode = 1; });
