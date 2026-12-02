const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.argv[2] || "playwright");

const entry = pathToFileURL(resolve(process.argv[3] || "index.html")).href;

async function checkRecipeMotion() {
  const browser = await chromium.launch({executablePath: process.env.BROWSER_EXECUTABLE});
  try {
    const page = await browser.newPage({offline: true, viewport: {width: 375, height: 800}, reducedMotion: "reduce"});
    const external = [];
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", request => { if (/^https?:/.test(request.url())) external.push(request.url()); });
    await page.goto(entry);
    await page.getByRole("link", {name: "Начать"}).click();
    await page.locator("label.portrait-card").first().click();
    await page.getByRole("button", {name: "Выбрать"}).click();

    // Load the actual first frame in the browser, including alternate appliance versions.
    const totals = await page.evaluate(async () => {
      const clips = new Set();
      let stepCount = 0;
      for (const recipe of dinnerRecipes) {
        stepCount += recipe.steps.length;
        recipe.steps.forEach((_, idx) => {
          for (const tools of recipe.toolOptions) clips.add(recipeStepVideo(recipe, idx, tools));
        });
      }
      const remaining = [...clips];
      async function decode() {
        const probe = document.createElement("video");
        probe.muted = true;
        probe.preload = "auto";
        try {
          while (remaining.length) {
            const src = remaining.pop();
            await new Promise((ok, fail) => {
              const timeout = setTimeout(() => fail(new Error("Timed out decoding " + src)), 10000);
              probe.onerror = () => { clearTimeout(timeout); fail(new Error("Could not decode " + src)); };
              probe.onloadeddata = () => {
                clearTimeout(timeout);
                if (probe.videoWidth > 0 && probe.duration > 0) ok();
                else fail(new Error("Empty video " + src));
              };
              probe.src = src;
            });
          }
        } finally {
          probe.onloadeddata = probe.onerror = null;
          probe.removeAttribute("src");
          probe.load();
        }
      }
      await Promise.all([decode(), decode(), decode()]);
      return {recipes: dinnerRecipes.length, steps: stepCount, clips: clips.size};
    });
    assert.ok(totals.clips >= totals.steps);

    async function openStep(recipeId, tools) {
      const href = await page.evaluate(({recipeId, tools}) => {
        const recipe = dinnerRecipes.find(item => item.id === recipeId);
        return catalogDinnerHref(recipe, undefined, tools);
      }, {recipeId, tools});
      await page.goto(entry + href);
      await page.locator("#recipe-cook").click();
      await page.waitForFunction(() => document.getElementById("cooking-animation").readyState >= 2);
    }

    const video = page.locator("#cooking-animation");
    for (const tool of ["stove", "kettle"]) {
      await openStep("rf-174147", [tool]);
      assert.match(await video.getAttribute("src"), new RegExp("01-" + tool + "\\.mp4$"));
      assert.ok(await video.evaluate(v => v.paused && v.loop && v.muted));
      await page.locator("#cooking-recipe").click();
    }
    await openStep("dinner-chicken-potato-traybake", ["oven"]);
    await page.getByRole("button", {name: "Включить анимацию"}).click();
    await page.waitForFunction(() => document.getElementById("cooking-animation").currentTime > 0.1);
    await page.getByRole("button", {name: "Пауза анимации"}).click();
    await page.locator("#cooking-next").click();
    await page.waitForFunction(() => document.getElementById("cooking-animation").src.endsWith("/02.mp4"));
    assert.ok(await video.evaluate(v => v.paused));
    await page.getByRole("button", {name: "Включить анимацию"}).click();
    await page.locator("#cooking-recipe").click();
    assert.ok(await video.evaluate(v => v.paused));
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    console.log("Offline cooking clips decoded:", totals, "Reduced motion, pause and appliance switching passed.");
  } finally { await browser.close(); }
}

checkRecipeMotion().catch(error => { console.error(error); process.exitCode = 1; });
