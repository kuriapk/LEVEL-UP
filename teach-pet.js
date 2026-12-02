"use strict";

const teachBookList = document.querySelector("#teach-book-list");
const teachBookStatus = document.querySelector("#teach-book-status");
const teachDialog = document.querySelector("#teach-dialog");
const teachForm = document.querySelector("#teach-form");
let teachingRecipe = null;

function isCompletedLesson(entry) {
  return Boolean(entry.recipeId && Number.isInteger(entry.lessonHints) && entry.lessonHints >= 0 && entry.lessonHints <= 2);
}

function teachingRecord(recipeId, progress) {
  const cooks = progress.history.filter(entry => entry.recipeId === recipeId);
  const learned = cooks.find(isCompletedLesson);
  const pending = Object.entries(progress.pending).find(([, entry]) => entry.recipeId === recipeId && isCompletedLesson(entry));
  return { cooks, learned, pending };
}

function teachingAction(title, action, recipeId) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "back";
  button.textContent = title;
  button.dataset.action = action;
  button.dataset.recipe = recipeId;
  return button;
}

function relatedTeachingRecipe(recipe) {
  const ingredients = new Set(recipe.ingredients.map(item => normalizeIngredient(item.name)));
  const actions = new Set(recipe.steps.map(step => step[0]));
  const seasonings = new Set(["соль", "вода", "растительное масло", "масло", "специи"]);
  const score = other => other.ingredients.reduce((sum, item) => {
    const name = normalizeIngredient(item.name);
    return sum + (ingredients.has(name) && !seasonings.has(name) ? 5 : 0);
  }, 0) + new Set(other.steps.map(step => step[0]).filter(action => actions.has(action))).size;
  return dinnerRecipes.filter(other => other.id !== recipe.id).sort((a, b) => score(b) - score(a))[0];
}

function renderTeachingBook(progress) {
  const cooked = new Set(progress.history.map(entry => entry.recipeId).filter(Boolean));
  const recipes = dinnerRecipes.filter(recipe => cooked.has(recipe.id));
  if (!recipes.length) recipes.push(dinnerRecipes.find(recipe => recipe.id === "buckwheat-vegetables"));
  const items = recipes.map(recipe => {
    const { cooks, learned, pending } = teachingRecord(recipe.id, progress);
    const item = document.createElement("li");
    const title = document.createElement("h3");
    title.textContent = recipe.title;
    const note = document.createElement("p");
    item.append(title, note);
    if (learned) {
      note.textContent = `Урок с питомцем пройден. Подсказок при подготовке — ${learned.lessonHints} из 2.`;
      title.textContent = `Могу приготовить «${recipe.title}»`;
      const related = relatedTeachingRecipe(recipe);
      item.append(teachingAction(`Попробовать похожее блюдо · ${related.title}`, "practice", related.id));
    } else if (pending) {
      note.textContent = "Продукты и первый шаг ты уже вспомнил. Осталось приготовить блюдо.";
      item.append(teachingAction("Продолжить урок", "lesson", recipe.id));
    } else if (cooks.length >= 2) {
      note.textContent = "Питомец готов учиться у тебя.";
      item.append(teachingAction("Научить питомца", "lesson", recipe.id));
    } else {
      note.textContent = `Готовок до урока · ${cooks.length} из 2`;
      item.append(teachingAction(cooks.length ? "Приготовить ещё раз" : "Приготовить первый раз", "practice", recipe.id));
    }
    return item;
  });
  teachBookList.replaceChildren(...items);
  teachBookStatus.textContent = "";
}

function teachingOptions(container, type, name, choices) {
  container.replaceChildren(...[...choices].sort((a, b) => a.localeCompare(b, "ru")).map(text => {
    const input = document.createElement("input");
    input.type = type;
    input.name = name;
    input.value = text;
    const label = document.createElement("label");
    label.append(input, text);
    return label;
  }));
}

function showTeachingLesson(recipe, tools) {
  const ingredients = recipe.ingredients.map(item => normalizeIngredient(item.name));
  const correct = ingredients.filter(name => name !== "вода").slice(0, 2);
  const extra = ["клубника", "маслины", "кукуруза", "каперсы"].find(name => !ingredients.includes(name));
  const [first, second] = recipe.steps.slice(0, 2).map(step => describeCookingStep(step, tools).instruction);
  teachingRecipe = { recipe, tools, correct, first };
  const pet = companionFor(selected);
  document.querySelector("#teach-pet-art").replaceChildren(companionImage(pet));
  document.querySelector("#teach-pet-name").textContent = pet.name;
  document.querySelector("#teach-title").textContent = `Научи меня готовить «${recipe.title}»`;
  teachingOptions(document.querySelector("#teach-ingredients"), "checkbox", "ingredients", [...correct, extra]);
  teachingOptions(document.querySelector("#teach-steps"), "radio", "first", [first, second]);
  document.querySelector("#teach-pantry-hint").textContent = `В этом рецепте понадобятся ${correct.join(" и ")}.`;
  document.querySelector("#teach-step-hint").textContent = first;
  document.querySelector("#teach-answer").textContent = "";
  for (const hint of teachDialog.querySelectorAll("details")) {
    hint.open = false;
    delete hint.dataset.used;
  }
  teachDialog.showModal();
  playTeachingIntro(true);
}

function playTeachingIntro(automatic) {
  playCompanionSpeech("teach-intro", companionFor(selected), document.querySelector("#teach-listen"),
    document.querySelector("#teach-voice-status"), automatic);
}
document.querySelector("#teach-listen").addEventListener("click", () => playTeachingIntro(false));
teachDialog.addEventListener("close", () => {
  if (speakingTip && teachDialog.contains(speakingTip.button)) stopCompanionSpeech();
});

teachBookList.addEventListener("click", async event => {
  const button = event.target.closest("button[data-recipe]");
  if (!button || button.disabled) return;
  const recipe = dinnerRecipes.find(item => item.id === button.dataset.recipe);
  if (!recipe) return;
  const route = location.hash;
  const { cooks, pending, learned } = teachingRecord(recipe.id, dinnerProgress());
  const tools = cooks.at(-1)?.tools ?? recipe.toolOptions[0];
  if (button.dataset.action === "practice") {
    button.disabled = true;
    try {
      const href = await catalogDinnerHref(recipe, undefined, tools);
      if (location.hash === route) location.hash = href;
    } catch { teachBookStatus.textContent = "Не удалось открыть рецепт. Попробуй ещё раз."; }
    finally { button.disabled = false; }
  } else if (pending) {
    location.hash = dinnerCookingHref(recipe.id, 1, pending[0]);
  } else if (cooks.length >= 2 && !learned) {
    showTeachingLesson(recipe, tools);
  } else {
    renderTeachingBook(dinnerProgress());
  }
});

for (const hint of teachDialog.querySelectorAll("details")) {
  hint.addEventListener("toggle", () => { if (hint.open) hint.dataset.used = "true"; });
}
teachForm.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = teachForm.querySelector("[type=submit]");
  if (submit.disabled || !teachingRecipe) return;
  const { recipe, tools, correct, first } = teachingRecipe;
  const data = new FormData(teachForm);
  const chosen = data.getAll("ingredients");
  const status = document.querySelector("#teach-answer");
  if (chosen.length !== correct.length || !correct.every(name => chosen.includes(name))) {
    status.textContent = "Давай ещё раз сверим продукты. Можно открыть подсказку.";
    return;
  }
  if (data.get("first") !== first) {
    status.textContent = "Что нужно сделать в самом начале? Подсказка по шагам рядом.";
    return;
  }
  submit.disabled = true;
  const hints = teachDialog.querySelectorAll("details[open], details[data-used]").length;
  try {
    const id = await updateProgress(progress => {
      const record = teachingRecord(recipe.id, progress);
      if (record.pending) return { value: record.pending[0], changed: false };
      if (record.cooks.length < 2 || record.learned) return { value: null, changed: false };
      const value = `repeat-lesson-${newActivityId()}`;
      progress.pending[value] = { recipeId: recipe.id, tools, lessonHints: hints };
      return { value, changed: true };
    });
    if (!teachDialog.open) return;
    teachDialog.close();
    if (id) location.hash = dinnerCookingHref(recipe.id, 1, id);
    else renderTeachingBook(dinnerProgress());
  } catch {
    status.textContent = "Не удалось сохранить начало урока. Попробуй ещё раз.";
  } finally { submit.disabled = false; }
});
document.querySelector("#teach-close").addEventListener("click", () => teachDialog.close());
window.addEventListener("hashchange", () => { if (teachDialog.open) teachDialog.close(); });

function renderTeachingResult(entry, progress) {
  const panel = document.querySelector("#teach-ready");
  const { cooks, learned } = teachingRecord(entry.recipeId, progress);
  panel.hidden = !isCompletedLesson(entry) && (cooks.length < 2 || Boolean(learned));
  if (panel.hidden) return;
  const firstLesson = progress.history.find(isCompletedLesson);
  panel.querySelector("span").textContent = isCompletedLesson(entry)
    ? `Урок пройден. ${firstLesson?.id === entry.id ? "Ты заработал первый фартук. " : ""}Блюдо появилось среди освоенных в кулинарной книге.`
    : "Ты готовил это блюдо дважды. Теперь ему можно научить питомца.";
}
