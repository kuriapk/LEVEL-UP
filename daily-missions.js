"use strict";

const xpPerLevel = 30;
const dailyPanel = document.querySelector(".daily-mission");
const dailyAction = document.querySelector("#daily-action");
const openDailyRecipe = document.querySelector("#daily-open-recipe");
const dailyAlternative = document.querySelector("#daily-alternative");
const dailyConditions = document.querySelector("#daily-conditions");
const dailyError = document.querySelector("#daily-error");
let displayedMissionDay = null;
let writingMissionDay = null;
let dailyChoices = [];
let dailyChoiceIndex = 0;

function localCalendarDay(date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

function validDailyAssignment(value) {
  return Boolean(value && Number.isSafeInteger(value.startedOn) && Number.isSafeInteger(value.assignedOn) &&
    ["cook", "repeat", "workout"].includes(value.kind));
}

function isRecipeRepeat(entry) {
  return Boolean(entry.recipeId && entry.id.startsWith("repeat-"));
}

function heroBadges(history) {
  const first = history.find(entry => entry.recipeId);
  const repeat = history.find(isRecipeRepeat);
  const badges = [];
  if (first) badges.push({ title: "Первое блюдо", entry: first });
  if (repeat) badges.push({ title: "Уже умею", entry: repeat });
  const firstLesson = history.find(isCompletedLesson);
  if (firstLesson) badges.push({ title: "Первый фартук", entry: firstLesson });
  return badges;
}

function renderBadgeList(id, badges) {
  const list = document.getElementById(id);
  list.replaceChildren(...badges.map(({ title }) => {
    const item = document.createElement("li");
    item.textContent = title;
    return item;
  }));
  list.hidden = badges.length === 0;
}

function renderHeroFrame(prefix, badges) {
  document.querySelector(`#${prefix}-portrait`).dataset.badges = String(badges.length);
}

function dailyMissionFor(progress, date = new Date()) {
  const day = localCalendarDay(date);
  const saved = validDailyAssignment(progress.daily) ? progress.daily : null;
  const startedOn = saved?.startedOn ?? day;
  const index = Math.max(0, day - startedOn) % dailyMissions.length;
  const mission = dailyMissions[index];
  const hasSavedRecipe = mission.kind === "repeat" &&
    dinnerRecipes.some(recipe => Object.hasOwn(progress.savedRecipes, recipe.id));
  const kind = saved?.assignedOn === day ? saved.kind :
    mission.kind === "repeat" && !hasSavedRecipe ? "cook" : mission.kind;
  const complete = progress.history.some(entry => {
    if (localCalendarDay(new Date(entry.completedAt)) !== day) return false;
    if (kind === "workout") return Boolean(entry.workoutId);
    return kind === "repeat" ? isRecipeRepeat(entry) : Boolean(entry.recipeId);
  });
  return { ...mission, day, startedOn, index, kind, complete, fallback: mission.kind === "repeat" && kind === "cook" };
}

function saveDailyAssignment(mission) {
  const day = mission.day;
  if (writingMissionDay === day) return;
  writingMissionDay = day;
  updateProgress(progress => {
    if (progress.daily?.assignedOn === day && validDailyAssignment(progress.daily)) {
      return { changed: false, value: progress };
    }
    const current = dailyMissionFor(progress, new Date());
    if (day !== current.day) return { changed: false, value: progress };
    progress.daily = { startedOn: current.startedOn, assignedOn: day, kind: current.kind };
    return { changed: true, value: progress };
  }).then(progress => {
    if (!document.querySelector("#character").hidden &&
        progress.daily?.assignedOn === localCalendarDay(new Date()) &&
        (progress.daily.kind !== mission.kind || progress.daily.startedOn !== mission.startedOn)) {
      renderDailyToday(progress);
    }
  }).catch(() => {
    // The mission stays available for this visit when browser storage is blocked.
  }).finally(() => {
    if (writingMissionDay === day) writingMissionDay = null;
  });
}

function suitableSavedRecipes(progress) {
  if (!Object.keys(progress.savedRecipes).length) return [];
  const settings = readDinnerSettings() ?? submittedDinner;
  if (!settings) return [];
  return matchDinner({ ...settings, mealKey: "dinner" }).filter(match =>
    Object.hasOwn(progress.savedRecipes, match.recipe.id) && !match.missing?.length);
}

function showDailyChoice() {
  const choice = dailyChoices[dailyChoiceIndex];
  const panel = document.querySelector("#daily-recipe");
  panel.hidden = !choice;
  openDailyRecipe.hidden = !choice;
  dailyAlternative.hidden = dailyChoices.length < 2;
  if (!choice) return;
  const { recipe, tools, price } = choice;
  document.querySelector("#daily-recipe-title").textContent = recipe.title;
  document.querySelector("#daily-recipe-facts").textContent =
    `${recipe.minutes} мин · ${price === null ? priceText(price) : `${priceText(price)} за порцию`} · ${toolNames(tools)}`;
  const pantryNote = choice.missing ?
    "Из «Проверенных». Сверь продукты по списку перед готовкой." :
    "Из «Проверенных». Проверь, какие продукты есть сегодня.";
  const timingNote = dinnerTimingNote(dinnerExperience().get(recipe.id)?.timing);
  document.querySelector("#daily-recipe-note").textContent = [pantryNote, timingNote].filter(Boolean).join(" ");
}

function renderDailyToday(progress) {
  renderStreak(progress);
  const mission = dailyMissionFor(progress);
  if (!validDailyAssignment(progress.daily) || progress.daily.assignedOn !== mission.day) saveDailyAssignment(mission);
  if (displayedMissionDay !== mission.day) {
    dailyChoiceIndex = 0;
    displayedMissionDay = mission.day;
  }
  const before = progress.history.some(entry => entry.recipeId &&
    localCalendarDay(new Date(entry.completedAt)) < mission.day);
  const title = mission.fallback ? "Приготовь блюдо для первого повтора" :
    mission.index === 0 && before ? "Приготовь блюдо под свои условия" : mission.title;
  document.querySelector("#daily-day").textContent = `День ${mission.index + 1} из ${dailyMissions.length}`;
  document.querySelector("#daily-title").textContent = title;
  renderDailyCompanion(selected, mission, mission.fallback ? mission.fallbackTip : mission.tip);

  const badges = heroBadges(progress.history);
  renderBadgeList("hero-badges", badges);
  renderHeroFrame("chosen", badges);
  const levelXp = progress.xp % xpPerLevel;
  const bar = document.querySelector("#hero-level-bar");
  bar.max = xpPerLevel;
  bar.value = levelXp;
  document.querySelector("#hero-level").textContent = `Уровень ${Math.floor(progress.xp / xpPerLevel) + 1}`;
  document.querySelector("#hero-level-xp").textContent = `Ещё ${xpPerLevel - levelXp} XP до следующего уровня`;

  dailyChoices = mission.complete || mission.kind === "workout" ? [] : suitableSavedRecipes(progress);
  dailyChoiceIndex = Math.min(dailyChoiceIndex, Math.max(0, dailyChoices.length - 1));
  showDailyChoice();
  dailyPanel.dataset.complete = String(mission.complete);
  const status = document.querySelector("#daily-status");
  status.textContent = mission.complete ? "✓ Задание выполнено" :
    mission.kind === "repeat" && !dailyChoices.length ? "Проверь, какой знакомый рецепт подойдёт сегодня." : "";
  status.hidden = !status.textContent;
  document.querySelector("#daily-actions").hidden = mission.complete;
  dailyConditions.hidden = mission.kind === "workout" || (!dailyChoices.length && mission.kind !== "repeat");
  dailyAction.hidden = dailyChoices.length > 1;
  if (mission.kind === "workout") {
    dailyAction.href = "#workouts";
    dailyAction.textContent = "К тренировкам";
  } else if (mission.kind === "repeat") {
    dailyAction.href = "#saved";
    dailyAction.textContent = "К проверенным";
  } else {
    dailyAction.href = "#dinner/evening";
    dailyAction.textContent = dailyChoices.length ? "Выбрать другое блюдо" : "Выбрать блюдо";
  }
  // When a known recipe is offered, the direct recipe button is the main action.
  dailyAction.className = dailyChoices.length ? "back" : "primary";
  dailyError.hidden = true;
}

function renderDailyCalendar(progress) {
  const current = dailyMissionFor(progress).index;
  const list = document.querySelector("#daily-calendar");
  if (!list.children.length) {
    list.replaceChildren(...dailyMissions.map(({ title, tip }) => {
      const item = document.createElement("li");
      const heading = document.createElement("strong");
      const advice = document.createElement("p");
      heading.textContent = title;
      advice.textContent = tip;
      item.append(heading, advice);
      return item;
    }));
  }
  Array.from(list.children).forEach((item, index) => {
    if (index === current) item.setAttribute("aria-current", "date");
    else item.removeAttribute("aria-current");
  });
}

dailyAlternative.addEventListener("click", () => {
  if (!dailyChoices.length) return;
  dailyChoiceIndex = (dailyChoiceIndex + 1) % dailyChoices.length;
  showDailyChoice();
});

openDailyRecipe.addEventListener("click", async () => {
  const choice = dailyChoices[dailyChoiceIndex];
  if (!choice || openDailyRecipe.disabled) return;
  const progress = dinnerProgress();
  const latest = suitableSavedRecipes(progress).find(match => match.recipe.id === choice.recipe.id);
  if (!latest) {
    renderDailyToday(progress);
    return;
  }
  openDailyRecipe.disabled = true;
  dailyError.hidden = true;
  try {
    const href = await repeatDinnerRecipe(latest.recipe.id, latest.tools);
    if (location.hash !== "#character") return;
    if (href) location.hash = href;
    else renderDailyToday(dinnerProgress());
  } catch {
    dailyError.textContent = "Не удалось открыть повтор. Попробуй ещё раз.";
    dailyError.hidden = false;
  } finally {
    openDailyRecipe.disabled = false;
  }
});

function refreshDailyScreen() {
  if (location.hash === "#character") renderDailyToday(dinnerProgress());
  if (!document.querySelector("#progress").hidden) renderDailyCalendar(dinnerProgress());
}

window.addEventListener("levelup:daychange", refreshDailyScreen);
window.addEventListener("storage", event => {
  if ([dinnerProgressKey, dinnerStorageKey, moscowPricesKey].includes(event.key)) refreshDailyScreen();
});
