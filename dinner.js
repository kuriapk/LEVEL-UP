"use strict";

const dinnerStorageKey = "level-up-next.dinner.v1";
const defaultDinnerSettings = { minutes: 20, pantry: "", tools: [], noHeat: true, budget: null, priceStore: "", longOnly: false, easyEvening: false };
const shortDinnerLimit = 30;
const formatAmount = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });

function normalizeIngredient(text) {
  return text.trim().toLocaleLowerCase("ru-RU").replace(/ё/g, "е").replace(/\s+/g, " ");
}

function pantryList(text) {
  const names = text.split(/[,;\n]+/).map(normalizeIngredient).filter(Boolean);
  return names.length ? new Set(names) : null;
}

function matchDinner(settings) {
  const pantry = pantryList(settings.pantry);
  const allowedTools = settings.noHeat ? [] : settings.tools;
  const meal = meals[settings.mealKey ?? mealKeyAt()];
  const quotes = settings.priceStore ? readPriceQuotes() : {};
  const experience = dinnerExperience();
  const matches = [];
  for (const recipe of dinnerRecipes) {
    if (recipe.minutes > settings.minutes || (settings.longOnly && recipe.minutes <= shortDinnerLimit)) continue;
    const price = recipePrice(recipe, settings.priceStore, quotes);
    if (settings.budget !== null && (price === null || price > settings.budget)) continue;
    const tools = recipe.toolOptions.find(option => option.every(tool => allowedTools.includes(tool)));
    if (!tools) continue;
    const ingredients = recipe.ingredients.filter(({ name }) => normalizeIngredient(name) !== "вода");
    const available = pantry ? ingredients.filter(({ name, aliases }) =>
      [name, ...aliases].some(word => pantry.has(normalizeIngredient(word)))) : null;
    const missing = available ? ingredients.filter(item => !available.includes(item)) : null;
    const attemptId = settings.batchId ? `dinner-${settings.batchId}-${recipe.id}` : recipe.id;
    matches.push({ recipe, tools, missing, attemptId, price });
  }
  const rank = recipe => {
    const index = meal.categories.indexOf(recipe.category);
    return index < 0 ? meal.categories.length : index;
  };
  const easyOrder = (a, b) => {
    if (!settings.easyEvening) return 0;
    return Number(experience.get(a.id)?.timing === "over") - Number(experience.get(b.id)?.timing === "over") ||
      Number(experience.has(b.id)) - Number(experience.has(a.id)) ||
      a.activeMinutes - b.activeMinutes || a.steps.length - b.steps.length;
  };
  return matches.sort((a, b) => (a.missing?.length ?? 0) - (b.missing?.length ?? 0) ||
    easyOrder(a.recipe, b.recipe) || rank(a.recipe) - rank(b.recipe) ||
    dinnerPreference(experience, a.recipe.id) - dinnerPreference(experience, b.recipe.id) || b.tools.length - a.tools.length ||
    a.recipe.minutes - b.recipe.minutes || (a.price ?? Infinity) - (b.price ?? Infinity));
}

function readDinnerSettings() {
  const defaults = defaultDinnerSettings;
  try {
    const saved = JSON.parse(localStorage.getItem(dinnerStorageKey));
    if (!saved || typeof saved !== "object") return null;
    return {
      minutes: Number.isInteger(saved.minutes) && saved.minutes >= 1 && saved.minutes <= 1440 ? saved.minutes : defaults.minutes,
      pantry: typeof saved.pantry === "string" ? saved.pantry : defaults.pantry,
      tools: Array.isArray(saved.tools) ? saved.tools.filter(tool => Object.hasOwn(dinnerAppliances, tool)) : defaults.tools,
      noHeat: typeof saved.noHeat === "boolean" ? saved.noHeat : defaults.noHeat,
      budget: Number.isFinite(saved.budget) && saved.budget >= 0 ? saved.budget : defaults.budget,
      priceStore: Object.hasOwn(moscowStores, saved.priceStore) ? saved.priceStore : defaults.priceStore,
      longOnly: saved.longOnly === true && saved.minutes > shortDinnerLimit,
      mealKey: Object.hasOwn(meals, saved.mealKey) ? saved.mealKey : null,
      batchId: typeof saved.batchId === "string" && /^[0-9a-f-]{36}$/.test(saved.batchId) ? saved.batchId : null,
      evening: saved.evening === true,
      easyEvening: saved.easyEvening === true,
    };
  } catch {
    return null;
  }
}

const dinnerForm = document.querySelector("#dinner-form");
const resultSuggestion = document.querySelector("#match-suggestion");
let submittedDinner = readDinnerSettings();
let dinnerMatches = [];
function refreshDinnerMatches() {
  dinnerMatches = submittedDinner ? matchDinner(submittedDinner) : [];
}
const timeOptions = [...dinnerForm.querySelectorAll("[data-minutes]")];
const toolContainer = dinnerForm.querySelector("#dinner-tools");
toolContainer.insertAdjacentHTML("beforeend", Object.entries(dinnerAppliances).map(([tool, label]) =>
  `<label><input type="checkbox" name="tool" value="${tool}"> ${label}</label>`).join(""));
const toolOptions = [...toolContainer.querySelectorAll('[name="tool"]')];

function fillDinnerForm(settings) {
  dinnerForm.elements.minutes.value = settings.minutes;
  dinnerForm.elements.pantry.value = settings.pantry;
  dinnerForm.elements.budget.value = settings.budget ?? "";
  dinnerForm.elements.priceStore.value = settings.priceStore;
  dinnerForm.elements.longOnly.checked = settings.longOnly;
  dinnerForm.elements.noHeat.checked = settings.noHeat;
  for (const option of toolOptions) option.checked = !settings.noHeat && settings.tools.includes(option.value);
}

function updateTimeOptions() {
  const minutes = dinnerForm.elements.minutes.valueAsNumber;
  for (const option of timeOptions) {
    option.setAttribute("aria-pressed", String(Number(option.dataset.minutes) === minutes));
  }
  const canChooseLong = minutes > shortDinnerLimit;
  const longFilter = dinnerForm.elements.longOnly;
  longFilter.disabled = !canChooseLong;
  document.querySelector("#dinner-long-choice").hidden = !canChooseLong;
  if (!canChooseLong) longFilter.checked = false;
}

fillDinnerForm(submittedDinner ?? defaultDinnerSettings);
updateTimeOptions();

for (const option of timeOptions) {
  option.addEventListener("click", () => {
    dinnerForm.elements.minutes.value = option.dataset.minutes;
    updateTimeOptions();
  });
}

dinnerForm.addEventListener("input", ({ target }) => {
  if (target.name === "minutes") updateTimeOptions();
  if (target.name === "budget") target.setCustomValidity("");
  if (target.name === "noHeat" && target.checked) {
    for (const option of toolOptions) option.checked = false;
  } else if (target.name === "tool" && target.checked) {
    dinnerForm.elements.noHeat.checked = false;
  }
});

function toolNames(tools) {
  return tools.length ? tools.map(tool => dinnerAppliances[tool]).join(", ") : "Без нагрева";
}

function closestDinner(settings) {
  const allowed = settings.noHeat ? [] : settings.tools;
  const quotes = settings.priceStore ? readPriceQuotes() : {};
  const candidates = dinnerRecipes.flatMap(recipe => {
    if (settings.longOnly && recipe.minutes <= shortDinnerLimit) return [];
    const price = recipePrice(recipe, settings.priceStore, quotes);
    if (settings.budget !== null && price === null) return [];
    return recipe.toolOptions.map(tools => {
      const timeGap = Math.max(0, recipe.minutes - settings.minutes);
      const budgetGap = settings.budget === null ? 0 : Math.max(0, price - settings.budget);
      const missingTools = tools.filter(tool => !allowed.includes(tool));
      const changes = [];
      if (timeGap) changes.push(`Добавь ${timeGap} мин к лимиту, чтобы было ${recipe.minutes} мин.`);
      if (budgetGap) changes.push(`Укажи бюджет от ${formatAmount.format(price)} ₽ за порцию.`);
      if (missingTools.length) changes.push(`Укажи доступную технику: ${toolNames(missingTools)}.`);
      return { recipe, tools, price, changes, budgetGap, distance: timeGap + budgetGap / 10 + missingTools.length * 6 };
    });
  });
  return candidates.sort((a, b) => a.changes.length - b.changes.length ||
    Number(a.budgetGap > 0) - Number(b.budgetGap > 0) || a.distance - b.distance)[0];
}

function fillList(list, items) {
  list.replaceChildren(...items.map(text => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  }));
}

function dishPages() {
  if (!dinnerMatches.length) return [];
  const pageCount = Math.ceil(dinnerMatches.length / 6);
  const pageSize = Math.floor(dinnerMatches.length / pageCount);
  const extra = dinnerMatches.length % pageCount;
  let from = 0;
  return Array.from({ length: pageCount }, (_, index) => {
    const to = from + pageSize + Number(index < extra);
    const page = dinnerMatches.slice(from, to);
    from = to;
    return page;
  });
}

function resultRoute(page = 0) {
  return page ? `#dinner-result/${page + 1}` : "#dinner-result";
}

function pantrySummary(missing) {
  if (!missing) return "";
  if (!missing.length) return "Все продукты есть по списку";
  return `Нет в списке: ${missing.map(item => item.name).join(", ")}`;
}

function setPageLink(id, page, count) {
  const link = document.querySelector(id);
  if (page >= 0 && page < count) {
    link.href = resultRoute(page);
    link.removeAttribute("aria-disabled");
  } else {
    link.removeAttribute("href");
    link.setAttribute("aria-disabled", "true");
  }
}

function dishImage(recipe) {
  const path = dishPhotos[recipe.id]?.path;
  const image = document.createElement(path ? "img" : "span");
  image.className = "dish-image";
  if (path) {
    image.src = path;
    image.alt = "";
    image.decoding = "async";
  }
  return image;
}

function renderDinnerResult(pages, page) {
  const gallery = document.querySelector("#dish-grid");
  const empty = document.querySelector("#empty-results");
  gallery.hidden = !pages.length;
  empty.hidden = Boolean(pages.length);
  document.querySelector("#dish-pages").hidden = !pages.length;
  document.querySelector("[data-dinner-conditions]").href = submittedDinner.easyEvening ? "#dinner/easy" :
    submittedDinner.evening ? "#dinner/evening" : "#dinner";
  document.querySelector("#easy-result-note").hidden = !submittedDinner.easyEvening;
  document.querySelector("#dinner-price-note").textContent = submittedDinner.priceStore ?
    `Источник цен — ${moscowStores[submittedDinner.priceStore].name}, Москва` : "Цены за порцию · демо-оценки";
  document.querySelector("#dinner-result-title").textContent = pages.length ?
    `Результат подбора. Страница ${page + 1} из ${pages.length}` : "Результат подбора";
  if (!pages.length) {
    const closest = closestDinner(submittedDinner);
    const cause = document.createElement("p");
    if (!closest) {
      cause.textContent = "Для этой сети ещё нет сохранённых цен. Убери бюджет на порцию, выбери рецепт и добавь цены упаковок.";
      resultSuggestion.replaceChildren(cause);
      return;
    }
    const { recipe, tools, price, changes } = closest;
    const cost = price === null ? priceText(price) : `${priceText(price)} за порцию`;
    cause.textContent = `Ближайший вариант — «${recipe.title}». На него нужно ${recipe.minutes} мин. ${cost}. Техника — ${toolNames(tools)}.`;
    const list = document.createElement("ul");
    fillList(list, changes);
    resultSuggestion.replaceChildren(cause, list);
    return;
  }

  const experience = dinnerExperience();
  gallery.replaceChildren(...pages[page].map(({ recipe, tools, missing, attemptId, price }) => {
    const card = document.createElement("a");
    card.className = "dish-card";
    card.href = dinnerRecipeHref(recipe.id, attemptId);
    const body = document.createElement("div");
    body.className = "dish-card-body";
    const title = document.createElement("strong");
    title.textContent = recipe.title;
    const facts = document.createElement("span");
    const cost = price === null ? priceText(price) : `${priceText(price)} за порцию`;
    facts.textContent = `${recipe.minutes} мин · ${cost} · ${toolNames(tools)}`;
    body.append(title, facts);
    if (submittedDinner.easyEvening) {
      const effort = document.createElement("span");
      effort.textContent = `Активная готовка ≈ ${recipe.activeMinutes} мин · шагов: ${recipe.steps.length}`;
      body.append(effort);
    }
    if (missing) {
      const ingredients = document.createElement("span");
      ingredients.textContent = missing.length ? `Не хватает по списку: ${missing.length}` : pantrySummary(missing);
      body.append(ingredients);
    }
    const record = experience.get(recipe.id);
    const note = [record?.saved ? "В проверенных" : "", dinnerTimingNote(record?.timing)].filter(Boolean);
    if (note.length) {
      const personal = document.createElement("span");
      personal.textContent = note.join(" · ");
      body.append(personal);
    }
    card.append(dishImage(recipe), body);
    return card;
  }));
  setPageLink("#previous-page", page - 1, pages.length);
  setPageLink("#next-page", page + 1, pages.length);
}

function renderRecipe({ recipe, tools, missing }, page, attemptId = recipe.id) {
  renderRecipeContextTip(recipe, attemptId);
  document.querySelector("#recipe-title").textContent = recipe.title;
  document.querySelector("#recipe-time").textContent = `${recipe.minutes} мин`;
  showRecipePricing(recipe, attemptId.startsWith("basket-") ? "magnit" : submittedDinner?.priceStore);
  document.querySelector("#recipe-tools").textContent = toolNames(tools);
  const pantry = document.querySelector("#recipe-pantry");
  pantry.textContent = pantrySummary(missing);
  pantry.hidden = !pantry.textContent;
  const timing = document.querySelector("#recipe-timing-note");
  timing.textContent = dinnerTimingNote(dinnerExperience().get(recipe.id)?.timing);
  timing.hidden = !timing.textContent;
  for (const [field, unit] of Object.entries({ kcal: "ккал", protein: "г", fat: "г", carbs: "г" })) {
    document.querySelector(`#recipe-${field}`).textContent = `≈ ${formatAmount.format(recipe.nutrition[field])} ${unit}`;
  }
  document.querySelector("#recipe-ingredients-title").textContent = `Ингредиенты · порций: ${recipe.servings}`;
  fillList(document.querySelector("#recipe-ingredients"), recipe.ingredients.map(({ name, quantity }) => `${name} — ${quantity}`));
  fillList(document.querySelector("#recipe-steps"), recipe.steps.map(step => {
    const { minutes, instruction } = describeCookingStep(step, tools);
    return `≈ ${minutes} мин · ${instruction}`;
  }));
  const temperature = document.querySelector("#recipe-temperature");
  temperature.textContent = recipe.temperature || "";
  temperature.hidden = !recipe.temperature;
  const source = document.querySelector("#recipe-source");
  const photo = document.querySelector("#photo-source");
  const photoUrl = dishPhotos[recipe.id]?.source;
  document.querySelector("#recipe-image-note").hidden = !dishPhotos[recipe.id]?.generated;
  source.hidden = !recipe.source;
  source.textContent = recipe.source === photoUrl ? "Источник рецепта и фото" : "Источник рецепта";
  if (recipe.source) source.href = recipe.source;
  else source.removeAttribute("href");
  photo.hidden = !photoUrl || recipe.source === photoUrl;
  photo.textContent = "Фото похожего блюда";
  if (photoUrl) photo.href = photoUrl;
  else photo.removeAttribute("href");
  const back = document.querySelector("#recipe-back");
  if (attemptId.startsWith("basket-")) {
    back.href = "#basket";
    back.textContent = "← К корзине";
  } else if (attemptId.startsWith("stove-")) {
    back.href = "#stove";
    back.textContent = "← К плану плиты";
  } else if (attemptId.startsWith("door-")) {
    back.href = "#character";
    back.textContent = "← В комнату";
  } else if (attemptId.startsWith("repeat-")) {
    back.href = "#saved";
    back.textContent = "← К проверенным";
  } else {
    back.href = page < 0 ? "#character" : resultRoute(page);
    back.textContent = page < 0 ? "← В комнату" : "← К блюдам";
  }
  const easy = submittedDinner?.easyEvening && page >= 0 &&
    dinnerMatches.some(match => match.recipe.id === recipe.id && match.attemptId === attemptId);
  document.querySelector("#easy-prep").hidden = !easy;
  const cookLink = document.querySelector("#recipe-cook");
  cookLink.href = dinnerCookingHref(recipe.id, 1, attemptId);
  cookLink.querySelector("[data-cook-label]").textContent = easy ? "Всё под рукой, начать" : "Приготовить";
}

dinnerForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(dinnerForm);
  const budgetText = data.get("budget").trim();
  const budget = budgetText === "" ? null : Number(budgetText.replace(",", "."));
  if (budgetText && (!/^\d+(?:[.,]\d{1,2})?$/.test(budgetText) || !Number.isFinite(budget))) {
    dinnerForm.elements.budget.setCustomValidity("Введи сумму в рублях, например 100 или 125,50.");
    dinnerForm.elements.budget.reportValidity();
    return;
  }
  const settings = {
    minutes: dinnerForm.elements.minutes.valueAsNumber,
    pantry: data.get("pantry").trim(),
    tools: data.getAll("tool"),
    noHeat: data.has("noHeat"),
    budget,
    priceStore: Object.hasOwn(moscowStores, data.get("priceStore")) ? data.get("priceStore") : "",
    longOnly: data.has("longOnly"),
    evening: ["#dinner/evening", "#dinner/easy"].includes(location.hash),
    easyEvening: location.hash === "#dinner/easy",
    batchId: newActivityId(),
  };
  settings.mealKey = settings.evening ? "dinner" : mealKeyAt();
  try {
    localStorage.setItem(dinnerStorageKey, JSON.stringify(settings));
  } catch {
    // The current form remains available when storage is blocked.
  }
  submittedDinner = settings;
  dinnerMatches = matchDinner(settings);
  location.hash = "dinner-result";
});
