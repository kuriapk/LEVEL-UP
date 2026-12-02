const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.argv[2] || "playwright");

async function checkImage() {
  const browser = await chromium.launch({executablePath: process.env.BROWSER_EXECUTABLE});
  try {
    const page = await browser.newPage({offline: true, viewport: {width: 375, height: 800}});
    await page.addInitScript(() => {
      localStorage.setItem("level-up-next.portrait.v1", JSON.stringify({portrait: "glasses", name: "Соня"}));
      const recipeId = "buckwheat-vegetables";
      const history = [recipeId, "repeat-test"].map(id => ({
        id, recipeId, xp: 10, tools: ["stove"], completedAt: new Date().toISOString(),
      }));
      localStorage.setItem("level-up-next.progress.v1", JSON.stringify({xp: 20, history}));
      Object.defineProperty(navigator, "canShare", {value: ({files}) => files[0]?.type === "image/png"});
      Object.defineProperty(navigator, "share", {value: async ({files}) => {
        const [file] = files;
        const reader = new FileReader();
        reader.onload = () => { window.sentPng = reader.result; };
        reader.readAsDataURL(file);
      }});
    });
    const entry = pathToFileURL(resolve(process.argv[3] || "index.html")).href;
    await page.goto(entry + "#progress");
    await page.locator("#achievement-card-open").click();
    const send = page.getByRole("button", {name: "Поделиться картинкой"});
    const canvas = page.locator(".achievement-card-dialog canvas");
    await send.click();
    await page.waitForFunction(() => window.sentPng);
    const first = await page.evaluate(() => window.sentPng);
    assert.equal(first, await canvas.evaluate(el => el.toDataURL()));
    await page.getByRole("checkbox", {name: "Имя героя"}).check();
    await send.click();
    await page.waitForFunction(old => window.sentPng !== old, first);
    assert.equal(await page.evaluate(() => window.sentPng), await canvas.evaluate(el => el.toDataURL()));
    await page.keyboard.press("Escape");
    await page.locator("#achievement-card-open").click();
    assert.equal(await page.getByRole("checkbox", {name: "Имя героя"}).isChecked(), false);
    await page.keyboard.press("Escape");
    await page.goto(entry + "#dinner-ready/repeat-test");
    await page.getByRole("button", {name: "Поделиться достижением"}).click();
    assert.ok(await page.getByRole("checkbox", {name: "Уже умею"}).isChecked());
    assert.equal(await page.getByRole("checkbox", {name: "Первое блюдо"}).isChecked(), false);
  } finally {
    await browser.close();
  }
}

checkImage().then(() => console.log("The current preview is passed to the share menu as a PNG."))
  .catch(error => { console.error(error); process.exitCode = 1; });
