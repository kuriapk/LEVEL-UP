"use strict";

const moscowPricesKey = "level-up-next.moscow-prices.v1";
const moscowStores = {
  magnit: { name: "Магнит", catalog: "https://magnit.ru/catalog/" },
  pyaterochka: { name: "Пятёрочка", catalog: "https://5ka.ru/catalog/" },
  dixy: { name: "Дикси", catalog: "https://dixy.ru/shop-map/" },
  perekrestok: { name: "Перекрёсток", catalog: "https://www.perekrestok.ru/" },
};

function recipePricedIngredients(recipe) {
  return recipe.ingredients.filter(item => item.name.trim().toLocaleLowerCase("ru-RU") !== "вода");
}

function validPriceQuotes(quotes) {
  return Boolean(quotes && Object.getPrototypeOf(quotes) === Object.prototype &&
    Object.entries(quotes).every(([store, recipes]) =>
      Object.hasOwn(moscowStores, store) && recipes && Object.getPrototypeOf(recipes) === Object.prototype &&
      Object.entries(recipes).every(([id, quote]) => {
        const recipe = dinnerRecipes.find(item => item.id === id);
        return recipe && quote && typeof quote.address === "string" && quote.address.trim().length > 0 &&
          quote.address.length <= 100 && /^\d{4}-\d{2}-\d{2}$/.test(quote.date) &&
          Array.isArray(quote.lines) && quote.lines.length === recipePricedIngredients(recipe).length &&
          quote.lines.every(line => line && [line.used, line.pack, line.rubles]
            .every(number => Number.isFinite(number) && number > 0 && number <= 1000000));
      })));
}

function readPriceQuotes() {
  try {
    const saved = JSON.parse(localStorage.getItem(moscowPricesKey));
    if (validPriceQuotes(saved)) return saved;
  } catch {
    // The recipe catalog and its demo estimates are still available.
  }
  return {};
}

function quoteCost(quote, servings) {
  const total = quote.lines.reduce((cost, { used, pack, rubles }) => cost + used * rubles / pack, 0);
  return Math.round(total / servings * 100) / 100;
}

function priceQuoteFor(store, recipeId, quotes) {
  return quotes[store]?.[recipeId] ?? verifiedMoscowPrices[store]?.[recipeId];
}

function recipePrice(recipe, store = "", quotes) {
  if (!store) return recipe.price;
  const quote = priceQuoteFor(store, recipe.id, quotes ?? readPriceQuotes());
  return quote ? quoteCost(quote, recipe.servings) : null;
}

function priceText(price) {
  return price === null ? "Цена пока неизвестна" : `≈ ${formatAmount.format(price)} ₽`;
}

function deviceDate() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(number => String(number).padStart(2, "0")).join("-");
}

function quoteDate(date) {
  return date.split("-").reverse().join(".");
}

const priceEditor = document.querySelector("#price-editor");
const editorStore = priceEditor.elements.retailStore;
const quoteIngredients = document.querySelector("#price-editor-ingredients");
const quoteStatus = document.querySelector("#price-editor-status");
let pricedRecipe = null;
let displayedPriceStore = "";

const storeOptions = Object.entries(moscowStores).map(([id, { name }]) => new Option(name, id));
editorStore.append(...storeOptions);
document.querySelector("#dinner-price-store").append(...storeOptions.map(option => option.cloneNode(true)));

function renderRecipePrice() {
  const quotes = readPriceQuotes();
  const price = recipePrice(pricedRecipe, displayedPriceStore, quotes);
  document.querySelector("#recipe-price").textContent = priceText(price);
  const meta = document.querySelector("#recipe-price-source");
  if (!displayedPriceStore) {
    meta.textContent = "Демо-оценка каталога. Источник по магазину не указан.";
  } else {
    const quote = priceQuoteFor(displayedPriceStore, pricedRecipe.id, quotes);
    const store = moscowStores[displayedPriceStore].name;
    const type = quotes[displayedPriceStore]?.[pricedRecipe.id] ? "Сохранённый расчёт" : "Снимок каталога";
    meta.textContent = quote ? `${store}, Москва · ${quote.address} · ${type} от ${quoteDate(quote.date)}${quote.note ? ` · ${quote.note}` : ""}` :
      `${store}, Москва. Добавь цены упаковок, чтобы рассчитать порцию.`;
  }
  const summary = document.querySelector("#price-store-comparison");
  summary.replaceChildren(...Object.entries(moscowStores).map(([store, { name }]) => {
    const item = document.createElement("li");
    const quote = priceQuoteFor(store, pricedRecipe.id, quotes);
    const portion = recipePrice(pricedRecipe, store, quotes);
    if (!quote) {
      item.textContent = `${name} · нет данных`;
      return item;
    }
    const packages = quote.lines.reduce((sum, line) => sum + Math.ceil(line.used / line.pack) * line.rubles, 0);
    item.textContent = `${name} · ${priceText(portion)} за порцию · если купить все упаковки ${formatAmount.format(packages)} ₽ · ${quoteDate(quote.date)}${quote.note ? ` · ${quote.note}` : ""}`;
    return item;
  }));
  renderVerifiedPriceLinks(quotes);
}

function renderVerifiedPriceLinks(quotes) {
  const store = editorStore.value;
  const verified = !quotes[store]?.[pricedRecipe.id] && verifiedMoscowPrices[store]?.[pricedRecipe.id];
  const list = document.querySelector("#price-verified-links");
  list.hidden = !verified;
  list.replaceChildren(...(verified?.lines ?? []).map(line => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = line.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `${line.product}, ${line.pack} ${line.unit} · ${formatAmount.format(line.rubles)} ₽`;
    item.append(link);
    return item;
  }));
}

function priceNumberField(label, field, value = "") {
  const container = document.createElement("label");
  container.textContent = label;
  const input = document.createElement("input");
  Object.assign(input, { name: field, type: "number", min: "0.01", max: "1000000", step: "any", required: true, value });
  container.append(input);
  return container;
}

function fillPriceEditor() {
  const store = editorStore.value;
  const quotes = readPriceQuotes();
  const quote = priceQuoteFor(store, pricedRecipe.id, quotes);
  document.querySelector("#price-editor-catalog").href = moscowStores[store].catalog;
  priceEditor.elements.retailAddress.value = quote?.address ?? "";
  priceEditor.elements.retailDate.value = quote?.date ?? deviceDate();
  quoteIngredients.replaceChildren(...recipePricedIngredients(pricedRecipe).map(({ name, quantity }, index) => {
    const line = quote?.lines[index];
    const amount = /^(\d+(?:[.,]\d+)?)\s*(?:г|мл|шт\.)$/iu.exec(quantity);
    const fields = document.createElement("fieldset");
    fields.className = "price-ingredient";
    const title = document.createElement("legend");
    title.textContent = `${name} · ${quantity}`;
    fields.append(title,
      priceNumberField("Нужно для рецепта", "used", line?.used ?? amount?.[1].replace(",", ".") ?? ""),
      priceNumberField("В упаковке", "pack", line?.pack ?? ""),
      priceNumberField("Цена упаковки, ₽", "rubles", line?.rubles ?? ""));
    return fields;
  }));
  renderVerifiedPriceLinks(quotes);
  quoteStatus.textContent = "";
}

function showRecipePricing(recipe, store) {
  if (pricedRecipe?.id !== recipe.id || displayedPriceStore !== (store ?? "")) {
    priceEditor.closest("details").open = false;
  }
  pricedRecipe = recipe;
  displayedPriceStore = store ?? "";
  editorStore.value = displayedPriceStore || Object.keys(moscowStores)[0];
  renderRecipePrice();
  fillPriceEditor();
}

function savePriceQuote(store, recipeId, quote) {
  const write = () => {
    const quotes = readPriceQuotes();
    quotes[store] ??= {};
    quotes[store][recipeId] = quote;
    if (!validPriceQuotes(quotes)) return false;
    localStorage.setItem(moscowPricesKey, JSON.stringify(quotes));
    return true;
  };
  return navigator.locks ? navigator.locks.request(moscowPricesKey, write) : Promise.resolve().then(write);
}

editorStore.addEventListener("change", fillPriceEditor);
priceEditor.addEventListener("submit", async event => {
  event.preventDefault();
  const store = editorStore.value;
  const recipeId = pricedRecipe.id;
  const address = priceEditor.elements.retailAddress.value.trim();
  if (!address) {
    quoteStatus.textContent = "Укажи адрес магазина или доставки в Москве.";
    return;
  }
  const lines = [...quoteIngredients.children].map(ingredient => Object.fromEntries(
    [...ingredient.querySelectorAll("input")].map(input => [input.name, input.valueAsNumber])));
  const date = priceEditor.elements.retailDate.value;
  const submit = priceEditor.querySelector('[type="submit"]');
  if (submit.disabled) return;
  submit.disabled = true;
  try {
    const saved = await savePriceQuote(store, recipeId, { date, address, lines });
    if (saved) refreshDinnerMatches();
    if (pricedRecipe.id !== recipeId || editorStore.value !== store || !location.hash.startsWith("#recipe/")) return;
    if (!saved) {
      quoteStatus.textContent = "Проверь количества, цены и дату расчёта.";
      return;
    }
    displayedPriceStore = store;
    renderRecipePrice();
    quoteStatus.textContent = "Расчёт сохранён. Его можно использовать при подборе по этому магазину.";
  } catch {
    if (pricedRecipe.id === recipeId && editorStore.value === store) quoteStatus.textContent = "Браузер не смог сохранить расчёт.";
  } finally {
    submit.disabled = false;
  }
});
