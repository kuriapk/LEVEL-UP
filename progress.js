"use strict";

function renderProgress(progress, hero) {
  renderHero("progress", hero);
  renderWeeklyReport(progress);
  document.querySelector("#progress-xp").textContent = `${progress.xp} XP`;
  document.querySelector("#progress-cooked").textContent = progress.history.filter(entry => entry.recipeId).length;
  document.querySelector("#progress-trained").textContent = progress.history.filter(entry => entry.workoutId).length;

  const entries = [...progress.history].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 20);
  const list = document.querySelector("#progress-entries");
  list.replaceChildren();
  document.querySelector("#progress-empty").hidden = entries.length > 0;
  const dateFormat = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Moscow",
  });
  let previousDay = "";
  let group;
  for (const entry of entries) {
    const date = new Date(entry.completedAt);
    const day = Number.isFinite(date.getTime()) ? dateFormat.format(date) : "Дата неизвестна";
    if (day !== previousDay) {
      const title = document.createElement("h3");
      title.textContent = day;
      group = document.createElement("ul");
      list.append(title, group);
      previousDay = day;
    }
    const recipe = dinnerRecipes.find(item => item.id === entry.recipeId);
    const plan = workoutPlans.find(item => item.id === entry.workoutId);
    const item = document.createElement("li");
    const title = recipe?.title ?? plan?.title ?? "Действие из истории";
    const href = recipe ? dinnerRecipeHref(recipe.id, entry.id) :
      plan && getWorkoutSession(plan.id, entry.place, entry.id, 1)
        ? workoutSessionHref({ plan, place: entry.place, id: entry.id }) : null;
    const label = document.createElement(href ? "a" : "span");
    label.textContent = title;
    if (href) label.href = href;
    item.append(label, ` · +${entry.xp} XP`);
    group.append(item);
  }
}

const transferField = document.querySelector("#progress-transfer");
const transferMessage = document.querySelector("#progress-message");
const transferMeasurements = document.querySelector("#progress-transfer-measurements");
const transferKeys = [
  "level-up-next.portrait.v1", dinnerProgressKey, dinnerStorageKey, workoutSettingsKey, moscowPricesKey, basketStorageKey,
];

function validateTransfer(records) {
  if (!records || Object.getPrototypeOf(records) !== Object.prototype ||
      !Object.hasOwn(records, transferKeys[0]) || !Object.hasOwn(records, dinnerProgressKey)) return false;
  const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const validTools = value => Array.isArray(value) && value.every(tool => Object.hasOwn(dinnerAppliances, tool));
  for (const [key, raw] of Object.entries(records)) {
    if (!transferKeys.includes(key) || typeof raw !== "string") return false;
    if (key === transferKeys[0] && Object.hasOwn(portraits, raw)) continue;
    const value = JSON.parse(raw);
    if (!object(value)) return false;
    if (key === transferKeys[0] && !validCharacterRecord(value)) return false;
    if (key === moscowPricesKey && !validPriceQuotes(value)) return false;
    if (key === basketStorageKey && !validBasketState(value)) return false;
    if (key !== dinnerProgressKey) continue;
    if (!Number.isSafeInteger(value.xp) || value.xp < 0 || !Array.isArray(value.history) ||
        !object(value.pending) || !object(value.savedRecipes)) return false;
    if (value.daily !== undefined && !validDailyAssignment(value.daily)) return false;
    if (value.weeklyGoal !== undefined && !validWeeklyGoal(value.weeklyGoal)) return false;
    if ([...value.history, ...Object.values(value.pending)].some(entry =>
      object(entry) && entry.lessonHints !== undefined && !isCompletedLesson(entry))) return false;
    if (value.doorNote !== undefined && !validDoorNote(value.doorNote)) return false;
    if (value.invites !== undefined && (!Array.isArray(value.invites) || !value.invites.every(validDinnerInvite))) return false;
    if (value.history.some(entry => !object(entry) || typeof entry.id !== "string" ||
        typeof entry.completedAt !== "string" || !Number.isSafeInteger(entry.xp) ||
        (entry.recipeId && !validTools(entry.tools)) ||
        (entry.basketExtraPurchase !== undefined && (!entry.recipeId || !entry.id.startsWith("basket-") || typeof entry.basketExtraPurchase !== "boolean")) ||
        (entry.timing !== undefined && (!entry.recipeId || !["on-time", "over"].includes(entry.timing))))) return false;
    if ([...Object.values(value.pending), ...Object.values(value.savedRecipes)].some(
      entry => !object(entry) || !validTools(entry.tools) ||
        (entry.savedAt !== undefined && typeof entry.savedAt !== "string"))) return false;
    if (value.savedWorkouts !== undefined && (!object(value.savedWorkouts) || Object.values(value.savedWorkouts).some(
      entry => !object(entry) || typeof entry.savedAt !== "string"))) return false;
  }
  return true;
}

function characterTransferRecord(raw) {
  if (Object.hasOwn(portraits, raw)) return raw;
  const record = JSON.parse(raw);
  if (!validCharacterRecord(record)) throw new Error("Invalid character save");
  const fields = profile => transferMeasurements.checked ? characterFields(profile) :
    {name: profile.name, petName: profile.petName || ""};
  const others = Object.fromEntries(Object.entries(record.others || {})
    .map(([portrait, profile]) => [portrait, fields(profile)]));
  return JSON.stringify({portrait: record.portrait, ...fields(record), others});
}

let lastExportedCode = "";
function exportProgress(selectCode) {
  try {
    const data = Object.fromEntries(transferKeys.flatMap(key => {
      const value = localStorage.getItem(key);
      return value === null ? [] : [[key, value]];
    }));
    data[transferKeys[0]] = characterTransferRecord(data[transferKeys[0]] ?? JSON.stringify(selected));
    data[dinnerProgressKey] ??= JSON.stringify(dinnerProgress());
    lastExportedCode = JSON.stringify({ format: "level-up-save-v1", data });
    transferField.value = lastExportedCode;
    if (selectCode) {
      transferField.focus();
      transferField.select();
    }
    transferMessage.textContent = "Скопируй выделенный код и перенеси его на другой компьютер.";
  } catch {
    transferField.value = lastExportedCode = "";
    transferMessage.textContent = "Не удалось создать код сохранения.";
  }
}
document.querySelector("#progress-export").addEventListener("click", () => exportProgress(true));
transferMeasurements.addEventListener("change", () => {
  if (lastExportedCode && transferField.value === lastExportedCode) exportProgress(false);
});

document.querySelector("#progress-import").addEventListener("click", () => {
  try {
    const save = JSON.parse(transferField.value);
    if (save?.format !== "level-up-save-v1" || !validateTransfer(save.data)) {
      transferMessage.textContent = "Этот код сохранения не подходит.";
      return;
    }
    if (!confirm("Заменить сохранение на этом компьютере данными из кода?")) return;
    const previous = transferKeys.map(key => [key, localStorage.getItem(key)]);
    try {
      for (const key of transferKeys) {
        if (Object.hasOwn(save.data, key)) localStorage.setItem(key, save.data[key]);
        else localStorage.removeItem(key);
      }
    } catch (error) {
      for (const [key, value] of previous) {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      }
      throw error;
    }
    location.reload();
  } catch {
    transferMessage.textContent = "Не удалось загрузить сохранение. Проверь, что код скопирован полностью.";
  }
});
