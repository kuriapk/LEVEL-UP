const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.argv[2] || "playwright");

async function checkExerciseClips() {
  const browser = await chromium.launch({executablePath: process.env.BROWSER_EXECUTABLE});
  try {
    const page = await browser.newPage({offline: true, viewport: {width: 375, height: 800}, reducedMotion: "reduce"});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(resolve(process.argv[3] || "index.html")).href);
    await page.getByRole("link", {name: "Начать"}).click();
    await page.locator("label.portrait-card").filter({has: page.locator('[value="glasses"]')}).click();
    await page.getByRole("button", {name: "Выбрать"}).click();
    await page.locator(".room-mat").click();
    await page.locator("#exercise-clip-library summary").click();
    const result = await page.evaluate(async () => {
      const topics = document.querySelector("#exercise-clip-topic");
      const variants = document.querySelector("#exercise-clip-variant");
      const video = document.querySelector("#exercise-library-video");
      const files = new Set();
      for (const topic of topics.options) {
        topics.value = topic.value;
        topics.dispatchEvent(new Event("change"));
        for (const variant of variants.options) {
          variants.value = variant.value;
          variants.dispatchEvent(new Event("change"));
          if (video.readyState < 2) await new Promise((ok, fail) => {
            const timeout = setTimeout(() => fail(new Error("Timed out: " + video.src)), 10000);
            video.onloadeddata = () => { clearTimeout(timeout); ok(); };
            video.onerror = () => { clearTimeout(timeout); fail(new Error("Could not decode " + video.src)); };
          });
          if (video.videoWidth !== 640 || video.videoHeight !== 360 || !(video.duration > 0) || !video.paused)
            throw new Error("Missing frame or unexpected autoplay: " + video.src);
          files.add(video.currentSrc);
        }
      }
      return {unique: files.size, fits: document.documentElement.scrollWidth <= innerWidth};
    });
    assert.deepEqual(result, {unique: 77, fits: true});
    await page.locator("#exercise-clip-library summary").click();
    await page.waitForFunction(() => !document.querySelector("#exercise-library-video").hasAttribute("src"));

    await page.locator('#workout-form input[value="band"]').check();
    await page.locator('#workout-form [type="submit"]').click();
    await page.locator("#workout-open").click();
    const stepVideo = page.locator("#exercise-step-clip video");
    await page.waitForFunction(() => document.querySelector("#exercise-step-clip video").readyState >= 2);
    assert.match(await stepVideo.getAttribute("src"), /glasses-10\.mp4$/);
    assert.ok(await stepVideo.evaluate(video => video.paused));
    await stepVideo.evaluate(video => video.play());
    await page.waitForFunction(() => document.querySelector("#exercise-step-clip video").currentTime > 0);
    await page.locator("#workout-next").click();
    await page.waitForFunction(() => document.querySelector("#exercise-step-clip video").getAttribute("src")?.endsWith("glasses-13.mp4"));
    assert.match(await stepVideo.getAttribute("src"), /glasses-13\.mp4$/);
    await page.locator("#workout-next").click();
    await page.locator("#exercise-step-clip").waitFor({state: "hidden"});
    assert.ok(await page.locator("#exercise-step-clip").isHidden());
    assert.equal(await stepVideo.getAttribute("src"), null);
    await page.locator("#workout-previous").click();
    await page.locator("#exercise-step-clip").waitFor({state: "visible"});
    await page.emulateMedia({reducedMotion: "no-preference"});
    await page.locator("#workout-previous").click();
    await page.waitForFunction(() => !document.querySelector("#exercise-step-clip video").paused);
    await page.locator("#workout-back").click();
    await page.locator("#workouts").waitFor({state: "visible"});
    assert.equal(await stepVideo.getAttribute("src"), null);
    assert.deepEqual(errors, []);
    console.log("77 offline gallery clips decoded; workout navigation, playback, reduced motion and mobile layout passed.");
  } finally {
    await browser.close();
  }
}

checkExerciseClips().catch(error => { console.error(error); process.exitCode = 1; });
