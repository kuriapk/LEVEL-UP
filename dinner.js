"use strict";

const dinnerStorageKey = "level-up-next.dinner.v1";
const defaultDinnerSettings = { minutes: 20, pantry: "", tools: [], noHeat: true, budget: null };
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
  const matches = [];
  for (const recipe of dinnerRecipes) {
    if (recipe.minutes > settings.minutes || (settings.budget !== null && recipe.price > settings.budget)) continue;
    const tools = recipe.toolOptions.find(option => option.every(tool => allowedTools.includes(tool)));
    if (!tools) continue;
    const ingredients = recipe.ingredients.filter(({ name }) => normalizeIngredient(name) !== "вода");
    const available = pantry ? ingredients.filter(({ name, aliases }) =>
      [name, ...aliases].some(word => pantry.has(normalizeIngredient(word)))) : null;
    const missing = available ? ingredients.filter(item => !available.includes(item)) : null;
    const attemptId = settings.batchId ? `dinner-${settings.batchId}-${recipe.id}` : recipe.id;
    matches.push({ recipe, tools, missing, attemptId });
  }
  const rank = recipe => {
    const index = meal.categories.indexOf(recipe.category);
    return index < 0 ? meal.categories.length : index;
  };
  return matches.sort((a, b) => (a.missing?.length ?? 0) - (b.missing?.length ?? 0) ||
    rank(a.recipe) - rank(b.recipe) || b.tools.length - a.tools.length ||
    a.recipe.minutes - b.recipe.minutes || a.recipe.price - b.recipe.price);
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
      mealKey: Object.hasOwn(meals, saved.mealKey) ? saved.mealKey : null,
      batchId: typeof saved.batchId === "string" && /^[0-9a-f-]{36}$/.test(saved.batchId) ? saved.batchId : null,
      evening: saved.evening === true,
    };
  } catch {
    return null;
  }
}

const dinnerForm = document.querySelector("#dinner-form");
const resultSuggestion = document.querySelector("#match-suggestion");
let submittedDinner = readDinnerSettings();
let dinnerMatches = submittedDinner ? matchDinner(submittedDinner) : [];
const timeOptions = [...dinnerForm.querySelectorAll("[data-minutes]")];
const toolContainer = dinnerForm.querySelector("#dinner-tools");
toolContainer.insertAdjacentHTML("beforeend", Object.entries(dinnerAppliances).map(([tool, label]) =>
  `<label><input type="checkbox" name="tool" value="${tool}"> ${label}</label>`).join(""));
const toolOptions = [...toolContainer.querySelectorAll('[name="tool"]')];

function fillDinnerForm(settings) {
  dinnerForm.elements.minutes.value = settings.minutes;
  dinnerForm.elements.pantry.value = settings.pantry;
  dinnerForm.elements.budget.value = settings.budget ?? "";
  dinnerForm.elements.noHeat.checked = settings.noHeat;
  for (const option of toolOptions) option.checked = !settings.noHeat && settings.tools.includes(option.value);
}

function updateTimeOptions() {
  for (const option of timeOptions) {
    option.setAttribute("aria-pressed", String(Number(option.dataset.minutes) === dinnerForm.elements.minutes.valueAsNumber));
  }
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
  const candidates = dinnerRecipes.flatMap(recipe => recipe.toolOptions.map(tools => {
    const timeGap = Math.max(0, recipe.minutes - settings.minutes);
    const budgetGap = settings.budget === null ? 0 : Math.max(0, recipe.price - settings.budget);
    const missingTools = tools.filter(tool => !allowed.includes(tool));
    const changes = [];
    if (timeGap) changes.push(`Добавь ${timeGap} мин к лимиту, чтобы было ${recipe.minutes} мин.`);
    if (budgetGap) changes.push(`Укажи бюджет от ${formatAmount.format(recipe.price)} ₽ за порцию.`);
    if (missingTools.length) changes.push(`Укажи доступную технику: ${toolNames(missingTools)}.`);
    return { recipe, tools, changes, budgetGap, distance: timeGap + budgetGap / 10 + missingTools.length * 6 };
  }));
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
  document.querySelector("[data-dinner-conditions]").href = submittedDinner.evening ? "#dinner/evening" : "#dinner";
  document.querySelector("#dinner-result-title").textContent = pages.length ?
    `Результат подбора. Страница ${page + 1} из ${pages.length}` : "Результат подбора";
  if (!pages.length) {
    const { recipe, tools, changes } = closestDinner(submittedDinner);
    const cause = document.createElement("p");
    cause.textContent = `Ближайший вариант — «${recipe.title}». На него нужно ${recipe.minutes} мин. Ориентир цены — ${formatAmount.format(recipe.price)} ₽ за порцию. Техника — ${toolNames(tools)}.`;
    const list = document.createElement("ul");
    fillList(list, changes);
    resultSuggestion.replaceChildren(cause, list);
    return;
  }

  gallery.replaceChildren(...pages[page].map(({ recipe, tools, missing, attemptId }) => {
    const card = document.createElement("a");
    card.className = "dish-card";
    card.href = dinnerRecipeHref(recipe.id, attemptId);
    const body = document.createElement("div");
    body.className = "dish-card-body";
    const title = document.createElement("strong");
    title.textContent = recipe.title;
    const facts = document.createElement("span");
    facts.textContent = `${recipe.minutes} мин · ≈ ${formatAmount.format(recipe.price)} ₽ за порцию · ${toolNames(tools)}`;
    body.append(title, facts);
    if (missing) {
      const ingredients = document.createElement("span");
      ingredients.textContent = missing.length ? `Не хватает по списку: ${missing.length}` : pantrySummary(missing);
      body.append(ingredients);
    }
    card.append(dishImage(recipe), body);
    return card;
  }));
  setPageLink("#previous-page", page - 1, pages.length);
  setPageLink("#next-page", page + 1, pages.length);
}

function renderRecipe({ recipe, tools, missing }, page, attemptId = recipe.id) {
  document.querySelector("#recipe-title").textContent = recipe.title;
  document.querySelector("#recipe-time").textContent = `${recipe.minutes} мин`;
  document.querySelector("#recipe-price").textContent = `≈ ${formatAmount.format(recipe.price)} ₽`;
  document.querySelector("#recipe-tools").textContent = toolNames(tools);
  const pantry = document.querySelector("#recipe-pantry");
  pantry.textContent = pantrySummary(missing);
  pantry.hidden = !pantry.textContent;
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
  source.hidden = !recipe.source;
  source.textContent = recipe.source === photoUrl ? "Источник рецепта и фото" : "Источник рецепта";
  if (recipe.source) source.href = recipe.source;
  else source.removeAttribute("href");
  photo.hidden = !photoUrl || recipe.source === photoUrl;
  photo.textContent = "Фото похожего блюда";
  if (photoUrl) photo.href = photoUrl;
  else photo.removeAttribute("href");
  const back = document.querySelector("#recipe-back");
  if (attemptId.startsWith("repeat-")) {
    back.href = "#saved";
    back.textContent = "← К проверенным";
  } else {
    back.href = page < 0 ? "#character" : resultRoute(page);
    back.textContent = page < 0 ? "← На «Сегодня»" : "← К блюдам";
  }
  document.querySelector("#recipe-cook").href = dinnerCookingHref(recipe.id, 1, attemptId);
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
    evening: location.hash === "#dinner/evening",
    batchId: crypto.randomUUID(),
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
