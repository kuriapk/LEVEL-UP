const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.argv[2] || "playwright");

const entry = pathToFileURL(resolve(process.argv[3] || "index.html")).href;
const profileKey = "level-up-next.portrait.v1";
const progressKey = "level-up-next.progress.v1";
const network = [];
const errors = [];

async function newPlayer(browser) {
  const page = await browser.newPage({offline: true, viewport: {width: 375, height: 800}});
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (/^https?:/.test(request.url())) network.push(request.url()); });
  await page.goto(entry);
  return page;
}

async function saveProfile(page) {
  await page.locator("#character-form button[type=submit]").click();
  await page.locator("#character").waitFor();
}

async function editProfile(page) {
  await page.locator("#edit-profile").click();
  await page.locator("#hero-name").waitFor();
}

async function openProgress(page) {
  await page.locator('#character a[href="#progress"]').click();
  await page.locator("#progress-title").waitFor();
}

async function weight(page) {
  return (await page.locator("#hero-weight").inputValue()).replace(",", ".");
}

async function checkProfiles(browser) {
  const page = await newPlayer(browser);
  await page.getByRole("link", {name: "Начать"}).click();
  const cards = page.locator("label.portrait-card");
  assert.equal(await cards.count(), 6);
  const portraits = await cards.locator("input").evaluateAll(inputs => inputs.map(input => input.value));
  const people = ["Лея", "Марк", "Рита", "Макс", "Яна", "Сэм"];
  const pets = ["Облако", "Мох", "Ирис", "Лёд", "Уголёк", "<b>Луч</b>"];
  for (let i = 0; i < portraits.length; i++) {
    if (i) await editProfile(page);
    await cards.nth(i).click();
    assert.equal(await page.locator("#hero-height").inputValue(), "");
    assert.equal(await page.locator("#hero-weight").inputValue(), "");
    await page.locator("#hero-name").fill(people[i]);
    await page.locator("#pet-name").fill(pets[i]);
    if (i === 0 || i === 5) {
      await page.locator("#hero-height").fill(i ? "171" : "182");
      await page.locator("#hero-weight").fill(i ? "64.7" : "83,6");
    }
    await saveProfile(page);
    await page.locator("#room-pet").waitFor();
    assert.equal(await page.locator("#chosen-name").innerText(), people[i]);
    assert.equal(await page.locator("#companion-name").innerText(), pets[i]);
    assert.ok((await page.locator("#room-pet").getAttribute("aria-label")).includes(pets[i]));
  }
  await page.reload();
  await editProfile(page);
  assert.equal(await weight(page), "64.7");
  await cards.first().click();
  assert.equal(await page.locator("#hero-name").inputValue(), people[0]);
  assert.equal(await page.locator("#pet-name").inputValue(), pets[0]);
  assert.equal(await page.locator("#hero-height").inputValue(), "182");
  assert.equal(await weight(page), "83.6");
  await page.locator("#hero-height").fill("-1");
  await page.locator("#hero-height").press("Enter");
  assert.ok(await page.locator("#character-form").isVisible());
  assert.equal(await page.locator("#hero-height").evaluate(field => field.checkValidity()), false);
  await page.locator("#hero-height").fill("");
  await page.locator("#hero-weight").fill("");
  await saveProfile(page);
  await page.reload();
  await editProfile(page);
  assert.equal(await page.locator("#hero-height").inputValue(), "");
  assert.equal(await page.locator("#hero-weight").inputValue(), "");
  await page.locator("#hero-height").fill("183");
  await page.locator("#hero-weight").fill("83.5");
  await saveProfile(page);
  await openProgress(page);
  await page.locator("#achievement-card-open").click();
  const nameOnCard = page.getByRole("checkbox", {name: "Имя героя"});
  assert.equal(await nameOnCard.isChecked(), false);
  const sharedCard = async () => {
    await page.locator("[data-card-copy]:enabled").waitFor();
    const url = await page.locator(".achievement-link-manual").inputValue();
    return Buffer.from(url.split("base64,")[1], "base64").toString("utf8");
  };
  assert.ok(!(await sharedCard()).includes(people[0]));
  await nameOnCard.check();
  const html = await sharedCard();
  assert.ok(html.includes(people[0]));
  for (const privateValue of ["83.5", "64.7", ...pets, "heightCm", "weightKg"]) assert.ok(!html.includes(privateValue));
  await page.keyboard.press("Escape");

  await page.getByText("Перенос сохранения", {exact: true}).click();
  const consent = page.locator("#progress-transfer-measurements");
  assert.equal(await consent.isChecked(), false);
  await page.locator("#progress-export").click();
  const code = page.locator("#progress-transfer");
  const without = JSON.parse(JSON.parse(await code.inputValue()).data[profileKey]);
  assert.equal(without.name, people[0]);
  assert.equal(without.petName, pets[0]);
  for (const hero of [without, ...Object.values(without.others)]) {
    assert.ok(hero.heightCm == null && hero.weightKg == null);
  }
  await consent.check();
  await page.locator("#progress-export").click();
  const exported = await code.inputValue();
  const withData = JSON.parse(JSON.parse(exported).data[profileKey]);
  assert.equal(withData.heightCm, 183);
  assert.equal(withData.weightKg, 83.5);
  assert.equal(withData.others[portraits[5]].heightCm, 171);
  assert.equal(withData.others[portraits[5]].weightKg, 64.7);
  await consent.uncheck();
  const redacted = JSON.parse(JSON.parse(await code.inputValue()).data[profileKey]);
  assert.ok(redacted.weightKg == null && redacted.others[portraits[5]].weightKg == null);

  const friend = await newPlayer(browser);
  await friend.getByRole("link", {name: "Начать"}).click();
  await friend.locator("label.portrait-card").first().click();
  assert.equal(await friend.locator("#hero-weight").inputValue(), "");
  await saveProfile(friend);
  await openProgress(friend);
  await friend.getByText("Перенос сохранения", {exact: true}).click();
  await friend.locator("#progress-transfer").fill(exported);
  friend.once("dialog", dialog => dialog.accept());
  await Promise.all([friend.waitForNavigation(), friend.locator("#progress-import").click()]);
  assert.equal(await friend.locator("#progress-name").innerText(), people[0]);
  await friend.locator('#progress a[href="#character"]').click();
  await editProfile(friend);
  assert.equal(await weight(friend), "83.5");
  await friend.locator("label.portrait-card").last().click();
  assert.equal(await friend.locator("#pet-name").inputValue(), pets[5]);
  assert.equal(await weight(friend), "64.7");
  await friend.locator("#pet-name").fill("");
  await saveProfile(friend);
  await friend.locator("#room-pet").waitFor();
  const restoredPetName = await friend.locator("#companion-name").innerText();
  assert.ok(restoredPetName.trim() && restoredPetName !== pets[5]);
}

async function checkLegacy(browser, old, name) {
  const page = await newPlayer(browser);
  await page.evaluate(({profileKey, progressKey, old}) => {
    localStorage.setItem(profileKey, old);
    localStorage.setItem(progressKey, JSON.stringify({xp: 20, history: [], pending: {}, savedRecipes: {}}));
  }, {profileKey, progressKey, old});
  await page.reload();
  await editProfile(page);
  assert.equal(await page.locator("#hero-name").inputValue(), name);
  assert.equal(await page.locator("#hero-weight").inputValue(), "");
  await page.locator("#pet-name").fill("Туча");
  await saveProfile(page);
  assert.equal(await page.locator("#companion-name").innerText(), "Туча");
  await openProgress(page);
  assert.equal(await page.locator("#progress-xp").innerText(), "20 XP");
  await page.close();
}

async function run() {
  const browser = await chromium.launch({executablePath: process.env.BROWSER_EXECUTABLE});
  try {
    await checkProfiles(browser);
    await checkLegacy(browser, "glasses", "");
    await checkLegacy(browser, JSON.stringify({portrait: "glasses", name: "Катя"}), "Катя");
    assert.deepEqual(network, []);
    assert.deepEqual(errors, []);
    console.log("Six hero and pet profiles, optional measurements, sharing, transfer and legacy saves passed offline.");
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
