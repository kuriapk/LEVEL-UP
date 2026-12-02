"use strict";

const basketForm = document.querySelector("#basket-form");
const basketChoice = document.querySelector("#basket-pair");
const basketBudget = document.querySelector("#basket-budget");
const basketFollowup = document.querySelector("#basket-followup");
const basketTools = ["stove", "microwave", "multicooker"];
let basketState;

for (const name of Object.keys(basketProducts)) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  Object.assign(input, { type: "checkbox", name: "basket-home", value: name });
  label.append(input, " " + name);
  document.querySelector("#basket-pantry").append(label);
}

function validBasketState(state) {
  return Boolean(state && Number.isFinite(state.budget) && state.budget >= 0 && state.budget <= 1000000 &&
    Array.isArray(state.tools) && state.tools.every(name => basketTools.includes(name)) &&
    Array.isArray(state.home) && state.home.every(name => Object.hasOwn(basketProducts, name)) &&
    Number.isInteger(state.pair) && state.pair >= 0 && state.pair < basketPairs.length &&
    typeof state.token === "string" && /^[a-f0-9-]{36}$/.test(state.token));
}

function storeBasketState() {
  try { localStorage.setItem(basketStorageKey, JSON.stringify(basketState)); }
  catch { /* The current session can still use the basket. */ }
}

function basketCost(pair, home) {
  const items = new Map();
  pair.forEach((recipe, evening) => {
    for (const line of basketRecipeLines(recipe)) {
      if (!items.has(line.name)) items.set(line.name, { ...line, amounts: [0, 0] });
      items.get(line.name).amounts[evening] += line.used;
    }
  });
  let total = 0;
  for (const item of items.values()) {
    const needed = item.amounts[0] + item.amounts[1];
    item.atHome = home.includes(item.name);
    item.count = item.atHome ? 0 : Math.ceil(needed / item.pack);
    item.leftover = item.atHome ? null : item.count * item.pack - needed;
    item.subtotal = item.count * Math.round(item.rubles * 100);
    total += item.subtotal;
  }
  return { pair, items: [...items.values()], total };
}

function basketMoney(kopecks) {
  return `${formatAmount.format(kopecks / 100)} ₽`;
}

function showBasketPlan(result) {
  const evenings = document.querySelector("#basket-evenings");
  const error = document.querySelector("#basket-error");
  error.hidden = true;
  const history = dinnerProgress().history;
  const historyIds = new Set(history.map(entry => entry.id));
  const attempts = result.pair.map(recipe => `basket-${basketState.token}-${basketState.pair}-${recipe.id}`);
  const secondDinner = history.find(entry => entry.id === attempts[1] && entry.recipeId === result.pair[1].id);
  basketFollowup.hidden = !secondDinner;
  basketFollowup.dataset.entry = secondDinner?.id || "";
  for (const radio of basketFollowup.querySelectorAll("input")) {
    radio.checked = secondDinner?.basketExtraPurchase === (radio.value === "yes");
  }
  evenings.replaceChildren(...result.pair.map((recipe, night) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "back";
    const done = historyIds.has(attempts[night]) ? " · Приготовлено" : "";
    button.textContent = `${night + 1}-й ужин · ${recipe.title} · ${recipe.minutes} мин · ${toolNames(recipe.toolOptions[0])}${done} →`;
    button.onclick = async () => {
      button.disabled = true;
      try {
        const href = await catalogDinnerHref(recipe, attempts[night]);
        if (location.hash === "#basket") location.hash = href;
      } catch {
        error.textContent = "Не удалось открыть рецепт. Попробуй ещё раз.";
        error.hidden = false;
      } finally { button.disabled = false; }
    };
    return button;
  }));
  if (attempts.every(id => historyIds.has(id))) {
    const repeat = document.createElement("button");
    repeat.type = "button";
    repeat.className = "back";
    repeat.textContent = "Запланировать эти ужины заново";
    repeat.onclick = () => {
      basketState.token = newActivityId();
      storeBasketState();
      renderBasketOptions();
    };
    evenings.append(repeat);
  }
  document.querySelector("#basket-total").textContent = `На кассе за два ужина · ${basketMoney(result.total)}`;
  document.querySelector("#basket-items").replaceChildren(...result.items.map(item => {
    const row = document.createElement("li");
    const heading = document.createElement("strong");
    const division = document.createElement("span");
    const source = document.createElement("a");
    heading.textContent = item.atHome ? `${item.name} · есть дома` :
      `${item.name} · ${item.count} × ${item.pack} ${item.unit} · ${basketMoney(item.subtotal)}`;
    const parts = item.amounts.map((amount, index) => `${index + 1}-й ужин — ${amount} ${item.unit}`);
    if (!item.atHome) parts.push(`останется в упаковках — ${item.leftover} ${item.unit}`);
    division.textContent = parts.join(" · ");
    source.href = item.url;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.textContent = `${item.product} · ${item.pack} ${item.unit} за ${basketMoney(Math.round(item.rubles * 100))}`;
    row.append(heading, division, source);
    return row;
  }));
}

function renderBasketOptions() {
  const pennies = Math.round(basketState.budget * 100);
  const available = basketPairs.map((pair, index) => ({ index, ...basketCost(pair, basketState.home) }))
    .filter(({ pair }) => pair.every(recipe => recipe.toolOptions.some(option => option.every(tool => basketState.tools.includes(tool)))))
    .sort((a, b) => a.total - b.total);
  const fits = available.filter(option => option.total <= pennies);
  document.querySelector("#basket-picker").hidden = fits.length < 2;
  document.querySelector("#basket-plan").hidden = !fits.length;
  const status = document.querySelector("#basket-status");
  if (!fits.length) {
    status.textContent = available.length ?
      `Самая доступная пара стоит ${basketMoney(available[0].total)}. До неё не хватает ${basketMoney(available[0].total - pennies)}. Проверь, какие продукты уже дома.` :
      "Для этих пар нужна другая техника. Проверь доступные приборы.";
    return;
  }
  const selection = fits.find(item => item.index === basketState.pair) ?? fits[0];
  basketState.pair = selection.index;
  basketChoice.replaceChildren(...fits.map(item => new Option(
    `${item.pair.map(recipe => recipe.title).join(" + ")} · ${basketMoney(item.total)}`, item.index)));
  basketChoice.value = String(selection.index);
  status.textContent = `Подходит пар: ${fits.length} из ${basketPairs.length}. После покупки в бюджете останется ${basketMoney(pennies - selection.total)}.`;
  showBasketPlan(selection);
}

function renderBasket() {
  try {
    const stored = JSON.parse(localStorage.getItem(basketStorageKey));
    if (validBasketState(stored)) basketState = stored;
  } catch { /* A fresh basket can be opened if storage is unavailable. */ }
  basketState ??= { budget: 500, tools: basketTools, home: [], pair: 0, token: newActivityId() };
  basketBudget.value = basketState.budget;
  for (const input of basketForm.querySelectorAll("input[type=checkbox]")) {
    input.checked = (input.name === "basket-tool" ? basketState.tools : basketState.home).includes(input.value);
  }
  document.querySelector("#basket-source").textContent = `Магнит · Москва, ${basketSnapshot.address}. Снимок цен от ${quoteDate(basketSnapshot.date)}. Ссылки на упаковки — в списке покупки.`;
  renderBasketOptions();
  storeBasketState();
}

basketForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(basketForm);
  basketState.budget = basketBudget.valueAsNumber;
  basketState.tools = data.getAll("basket-tool");
  basketState.home = data.getAll("basket-home");
  renderBasketOptions();
  storeBasketState();
  document.querySelector("#basket-result-title").focus();
});
basketChoice.addEventListener("change", () => {
  basketState.pair = Number(basketChoice.value);
  renderBasketOptions();
  storeBasketState();
});

basketFollowup.addEventListener("change", async event => {
  const id = basketFollowup.dataset.entry;
  if (!id || !event.target.matches("input[name=basket-extra]")) return;
  const extra = event.target.value === "yes";
  basketFollowup.disabled = true;
  try {
    await updateProgress(progress => {
      const entry = progress.history.find(item => item.id === id);
      if (!entry || entry.basketExtraPurchase === extra) return {changed: false};
      entry.basketExtraPurchase = extra;
      return {changed: true};
    });
  } catch {
    if (location.hash === "#basket" && basketFollowup.dataset.entry === id) {
      renderBasketOptions();
      const error = document.querySelector("#basket-error");
      error.textContent = "Не удалось сохранить ответ. Попробуй ещё раз.";
      error.hidden = false;
    }
  } finally {
    basketFollowup.disabled = false;
  }
});
