"use strict";

const dinnerProgressKey = "level-up-next.progress.v1";
const activityExperience = 10;
const dinnerDialog = document.querySelector("#dinner-confirm");
const dinnerConfirmForm = document.querySelector("#dinner-confirm-form");
const readySave = document.querySelector("#dinner-ready-save");
const readyRepeat = document.querySelector("#dinner-ready-repeat");
const finishStory = {
  sweater: "Отлично получилось. Пора к столу!",
  glasses: "Ужин готов, можно выдохнуть!",
  headphones: "Любимый трек и что-то вкусное. Отличный план!",
  hoodie: "Вот это пахнет вкусно!",
  backpack: "Есть! Теперь можно спокойно поесть.",
  braid: "Как здорово, что получилось!",
};

function readDinnerProgress() {
  const raw = localStorage.getItem(dinnerProgressKey);
  return raw ? JSON.parse(raw) : { xp: 0, history: [], pending: {}, savedRecipes: {} };
}

function dinnerProgress() {
  try {
    return readDinnerProgress();
  } catch {
    return { xp: 0, history: [], pending: {}, savedRecipes: {} };
  }
}

function updateProgress(change) {
  const write = () => {
    const progress = readDinnerProgress();
    const { value, changed } = change(progress);
    if (changed) localStorage.setItem(dinnerProgressKey, JSON.stringify(progress));
    return value;
  };
  return navigator.locks ? navigator.locks.request(dinnerProgressKey, write) : Promise.resolve().then(write);
}

function completeActivity(id, details) {
  return updateProgress(progress => {
    const previous = progress.history.find(item => item.id === id);
    if (previous) return { value: previous, changed: false };

    const entry = { id, ...details, completedAt: new Date().toISOString(), xp: activityExperience };
    progress.history.push(entry);
    progress.xp += entry.xp;
    delete progress.pending[id];
    return { value: entry, changed: true };
  });
}

function dinnerRecipeHref(recipeId, attemptId) {
  return `#recipe/${recipeId}${attemptId === recipeId ? "" : `/${attemptId}`}`;
}

function dinnerCookingHref(recipeId, step, attemptId) {
  return `#cook/${recipeId}/${step}${attemptId === recipeId ? "" : `/${attemptId}`}`;
}

function resolveDinnerAttempt(recipeId, attemptId, match, progress) {
  const completed = progress.history.find(item => item.id === attemptId && item.recipeId === recipeId);
  const pending = Object.hasOwn(progress.pending, attemptId) ? progress.pending[attemptId] : null;
  const stored = completed || (pending?.recipeId === recipeId ? pending : null);
  if (stored) {
    const recipe = match?.recipe || dinnerRecipes.find(item => item.id === recipeId);
    const missing = match?.attemptId === attemptId ? match.missing : null;
    return recipe ? { id: attemptId, recipe, tools: stored.tools, missing } : null;
  }
  return match && (attemptId === recipeId || attemptId === match.attemptId) ? { id: attemptId, ...match } : null;
}

function rememberDinnerAttempt(attempt) {
  return updateProgress(progress => {
    if (Object.hasOwn(progress.pending, attempt.id) || progress.history.some(entry => entry.id === attempt.id)) {
      return { changed: false };
    }
    progress.pending[attempt.id] = { recipeId: attempt.recipe.id, tools: attempt.tools };
    return { changed: true };
  });
}

function markDinnerReady(attempt) {
  return completeActivity(attempt.id, { recipeId: attempt.recipe.id, tools: attempt.tools });
}

function saveDinnerRecipe(entry) {
  return updateProgress(progress => {
    if (Object.hasOwn(progress.savedRecipes, entry.recipeId)) return { changed: false };
    progress.savedRecipes[entry.recipeId] = { tools: entry.tools, savedAt: new Date().toISOString() };
    return { changed: true };
  });
}

function repeatDinnerRecipe(recipeId) {
  return updateProgress(progress => {
    if (!Object.hasOwn(progress.savedRecipes, recipeId)) return { value: null, changed: false };
    const saved = progress.savedRecipes[recipeId];
    const id = `repeat-${crypto.randomUUID()}`;
    progress.pending[id] = { recipeId, tools: saved.tools };
    return { value: dinnerRecipeHref(recipeId, id), changed: true };
  });
}

function removeSavedDinnerRecipe(recipeId) {
  return updateProgress(progress => {
    const changed = Object.hasOwn(progress.savedRecipes, recipeId);
    if (changed) delete progress.savedRecipes[recipeId];
    return { changed };
  });
}

let visibleAttempt = null;
let readyEntry = null;

function setDinnerAttempt(attempt, progress) {
  if (dinnerDialog.open) dinnerDialog.close();
  visibleAttempt = attempt;
  const completed = attempt && progress.history.some(item => item.id === attempt.id);
  for (const action of document.querySelectorAll("[data-dinner-complete]")) {
    action.textContent = completed ? "Отметка о готовке" : "Приготовил";
  }
}

for (const action of document.querySelectorAll("[data-dinner-complete]")) {
  action.addEventListener("click", () => {
    if (!visibleAttempt) return;
    const completed = dinnerProgress().history.find(item => item.id === visibleAttempt.id);
    if (completed) {
      location.hash = `dinner-ready/${completed.id}`;
      return;
    }
    document.querySelector("#dinner-confirm-error").hidden = true;
    dinnerDialog.showModal();
  });
}

document.querySelector("#dinner-confirm-cancel").addEventListener("click", () => dinnerDialog.close());
dinnerConfirmForm.addEventListener("submit", async event => {
  event.preventDefault();
  const button = dinnerConfirmForm.querySelector('[type="submit"]');
  if (button.disabled || !visibleAttempt) return;
  const attempt = visibleAttempt;
  const originalRoute = location.hash;
  button.disabled = true;
  try {
    const entry = await markDinnerReady(attempt);
    if (location.hash === originalRoute) location.hash = `dinner-ready/${entry.id}`;
  } catch {
    const error = document.querySelector("#dinner-confirm-error");
    error.textContent = "Не удалось сохранить отметку. Попробуй ещё раз.";
    error.hidden = false;
  } finally {
    button.disabled = false;
  }
});

function renderDinnerReady(entry, progress, hero) {
  readyEntry = entry;
  const recipe = dinnerRecipes.find(item => item.id === entry.recipeId);
  renderHero("dinner-ready", hero);
  document.querySelector("#dinner-ready-dish").textContent = recipe.title;
  document.querySelector("#dinner-ready-reaction").textContent = finishStory[hero.portrait];
  document.querySelector("#dinner-ready-xp").textContent = `Начислено +${entry.xp} XP`;
  document.querySelector("#dinner-ready-total").textContent = `Всего ${progress.xp} XP`;
  const saved = Object.hasOwn(progress.savedRecipes, entry.recipeId);
  readySave.hidden = saved;
  document.querySelector("#dinner-ready-saved").hidden = !saved;
  readyRepeat.hidden = !saved;
  document.querySelector("#dinner-ready-error").hidden = true;
}

async function runDinnerReadyAction(button, action) {
  if (!readyEntry || button.disabled) return;
  const entry = readyEntry;
  const originalRoute = location.hash;
  button.disabled = true;
  try {
    const href = await action(entry);
    if (location.hash !== originalRoute) return;
    if (href) location.hash = href;
    else {
      renderDinnerReady(entry, dinnerProgress(), selected);
      (readyRepeat.hidden ? readySave : readyRepeat).focus();
    }
  } catch {
    const error = document.querySelector("#dinner-ready-error");
    error.textContent = "Не удалось сохранить изменения. Попробуй ещё раз.";
    error.hidden = false;
  } finally {
    button.disabled = false;
  }
}

readySave.addEventListener("click", () => runDinnerReadyAction(readySave, saveDinnerRecipe));
readyRepeat.addEventListener("click", () => runDinnerReadyAction(readyRepeat, entry => repeatDinnerRecipe(entry.recipeId)));
