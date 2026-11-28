"use strict";

const portraits = {
  sweater: "Персонаж в оранжевом свитере",
  glasses: "Персонаж в круглых очках",
  headphones: "Персонаж в джинсовой куртке и наушниках",
  hoodie: "Персонаж в жёлтом худи",
  backpack: "Персонаж в зелёной рубашке с рюкзаком",
  braid: "Персонаж со светлой косой и заколкой",
};

const storageKey = "level-up-next.portrait.v1";
const welcome = document.querySelector(".layout");
const picker = document.querySelector("#picker");
const today = document.querySelector("#character");
const dinner = document.querySelector("#dinner");
const dinnerResult = document.querySelector("#dinner-result");
const recipeScreen = document.querySelector("#recipe");
const form = document.querySelector("#character-form");
const submit = form.querySelector("button");

function loadCharacter() {
  const empty = { portrait: "", name: "" };
  try {
    const raw = localStorage.getItem(storageKey);
    if (Object.hasOwn(portraits, raw)) return { ...empty, portrait: raw };
    const saved = JSON.parse(raw);
    if (saved && Object.hasOwn(portraits, saved.portrait)) {
      return {
        portrait: saved.portrait,
        name: typeof saved.name === "string" ? saved.name.trim().slice(0, 24) : "",
      };
    }
  } catch {
    // Use an empty selection when the browser cannot read the save.
  }
  return empty;
}

let selected = loadCharacter();

function portraitPosition(index) {
  return `--portrait-x:${index % 3 * 50}%;--portrait-y:${Math.floor(index / 3) * 100}%`;
}

function renderHero(prefix, hero) {
  const image = document.querySelector(`#${prefix}-portrait`);
  image.style.cssText = portraitPosition(Object.keys(portraits).indexOf(hero.portrait));
  image.setAttribute("aria-label", portraits[hero.portrait]);
  const name = document.querySelector(`#${prefix}-name`);
  name.textContent = hero.name;
  name.hidden = !hero.name;
}

form.querySelector("#portraits").innerHTML = Object.entries(portraits).map(([id, label], index) =>
  `<label class="portrait-card">
    <input type="radio" name="portrait" value="${id}" aria-label="${label}" required>
    <span class="portrait" style="${portraitPosition(index)}" aria-hidden="true"></span>
  </label>`).join("");

function updateSubmit() {
  submit.disabled = !form.elements.portrait.value;
}

function showScreen(moveFocus = false) {
  const requested = location.hash.slice(1);
  const [screen, detail, argument, repeatId, exercise] = requested.split("/");
  const heroRoutes = ["character", "dinner", "dinner-result", "recipe", "cook", "dinner-ready", "saved", "workouts", "workout", "progress"];
  const pages = dishPages();
  const isRecipeRoute = screen === "recipe" || screen === "cook";
  const progress = dinnerProgress();
  const workout = screen === "workouts" ? getWorkoutResult(detail) : null;
  const session = screen === "workout" ? getWorkoutSession(detail, argument, repeatId, exercise) : null;
  const attemptId = (screen === "cook" ? repeatId : argument) || detail;
  const recipePage = isRecipeRoute ? pages.findIndex(page => page.some(item => item.recipe.id === detail)) : -1;
  const match = recipePage < 0 ? null : pages[recipePage].find(item => item.recipe.id === detail);
  const attempt = isRecipeRoute && detail ? resolveDinnerAttempt(detail, attemptId, match, progress) : null;
  const entry = screen === "dinner-ready" ? progress.history.find(item =>
    item.id === detail && dinnerRecipes.some(recipe => recipe.id === item.recipeId)) : null;
  const stepNumber = Number(argument);
  const step = attempt && Number.isSafeInteger(stepNumber) && stepNumber >= 1 && stepNumber <= attempt.recipe.steps.length
    ? stepNumber - 1 : 0;
  let route = "";
  if (heroRoutes.includes(screen)) {
    route = selected.portrait ? screen : "start";
  } else if (["start", "gender", "appearance"].includes(screen)) {
    route = "start";
  }
  if (route === "cook" && !attempt) route = "recipe";
  if (route === "dinner-result" && !submittedDinner) route = "dinner";
  if (route === "dinner-ready" && !entry) route = "character";
  if (route === "workout" && !session) route = "workouts";
  const evening = route === "dinner" && screen === "dinner" && detail === "evening";
  const meal = meals[evening ? "dinner" : mealKeyAt()];
  const requestedPage = screen === "dinner-result" && /^[1-9]\d*$/.test(detail || "") ? Number(detail) - 1 : 0;
  const page = Math.max(0, Math.min(requestedPage, pages.length - 1));
  const routeHash = route === "cook" ? dinnerCookingHref(detail, step + 1, attemptId).slice(1) :
    route === "recipe" && detail ? dinnerRecipeHref(detail, attemptId).slice(1) :
    route === "dinner-ready" ? `dinner-ready/${entry.id}` :
    route === "workouts" && workout ? `workouts/${workout.detail}` :
    route === "workout" ? workoutSessionHref(session, session.index).slice(1) :
    route === "dinner-result" ? resultRoute(page).slice(1) : evening ? "dinner/evening" : route;
  if (routeHash !== requested) history.replaceState(null, "", routeHash ? `#${routeHash}` : location.pathname + location.search);
  document.body.dataset.screen = ["cook", "dinner-ready"].includes(route) ? "recipe" : route || "welcome";
  welcome.hidden = Boolean(route);
  picker.hidden = route !== "start";
  today.hidden = route !== "character";
  dinner.hidden = route !== "dinner";
  dinnerResult.hidden = route !== "dinner-result";
  recipeScreen.hidden = route !== "recipe" && route !== "cook";
  document.querySelector("#saved").hidden = route !== "saved";
  document.querySelector("#workouts").hidden = route !== "workouts";
  document.querySelector("#progress").hidden = route !== "progress";
  workoutSessionScreen.hidden = route !== "workout";
  if (workoutConfirmation.open) workoutConfirmation.close();
  document.querySelector("#dinner-ready").hidden = route !== "dinner-ready";
  document.querySelector("#recipe-detail").hidden = route !== "recipe" || !attempt;
  document.querySelector("#recipe-back").hidden = route !== "recipe" || !attempt;
  document.querySelector("#recipe-unavailable").hidden = route !== "recipe" || Boolean(attempt);
  document.querySelector("#cooking-guide").hidden = route !== "cook";
  document.querySelector("#cooking-recipe").hidden = route !== "cook";
  document.querySelector(".header").hidden = route === "dinner-result" && pages.length > 0;
  document.querySelector("#app-clock").hidden = !heroRoutes.includes(route);
  const screens = {
    "": ["#welcome-title", "Level Up"],
    start: ["#picker-title", "Выбор персонажа — Level Up"],
    character: ["#character-title", "Сегодня — Level Up"],
    dinner: ["#dinner-title", `${meal.action} — Level Up`],
    "dinner-result": ["#dinner-result-title", "Результат подбора — Level Up"],
    recipe: ["#recipe-title", "Рецепт — Level Up"],
    cook: ["#cooking-step-title", "Приготовление — Level Up"],
    "dinner-ready": ["#dinner-ready-title", "Ужин готов — Level Up"],
    saved: ["#saved-title", "Проверенные — Level Up"],
    workouts: [workout ? "#workout-result-title" : "#workouts-title", "Тренировки — Level Up"],
    progress: ["#progress-title", "Мой прогресс — Level Up"],
    workout: [session && activeWorkout?.id === session.id ? "#workout-exercise-title" : "#workout-session-title", "Тренировка — Level Up"],
  };
  const [heading, title] = screens[route];
  document.title = title;

  setDinnerAttempt(route === "recipe" || route === "cook" ? attempt : null, progress);
  if (route !== "workout") activeWorkout = null;
  if (route === "character") {
    renderHero("chosen", selected);
  } else if (route === "progress") {
    renderProgress(progress, selected);
  } else if (route === "start") {
    form.elements.portrait.value = selected.portrait;
    form.elements.heroName.value = selected.name;
    updateSubmit();
  } else if (route === "dinner") {
    document.querySelector("#meal-title-text").textContent = meal.action;
  } else if (route === "dinner-result") {
    renderDinnerResult(pages, page);
  } else if (route === "recipe") {
    if (attempt) renderRecipe(attempt, recipePage, attemptId);
    else {
      document.querySelector("#recipe-title").textContent = "Рецепт недоступен";
      const back = document.querySelector("#recipe-unavailable-back");
      const fromSaved = attemptId?.startsWith("repeat-");
      back.href = fromSaved ? "#saved" : submittedDinner ? "#dinner-result" : "#dinner";
      back.textContent = fromSaved ? "К проверенным" : "К подбору блюд";
    }
  } else if (route === "cook") {
    renderCookingStep(attempt, step, attemptId);
    if (attempt.attemptId === attemptId && attemptId.startsWith("dinner-")) {
      rememberDinnerAttempt(attempt).catch(() => {
        // The current page can still use the match if the browser blocks storage.
      });
    }
  } else if (route === "dinner-ready") {
    renderDinnerReady(entry, progress, selected);
  } else if (route === "saved") {
    savedStatus.textContent = "";
    renderSavedRecipes(progress);
  } else if (route === "workouts") {
    renderWorkouts(workout, progress.savedWorkouts ?? {});
  } else if (route === "workout") {
    renderWorkoutSession(session, progress);
  }

  if (moveFocus) {
    const target = document.querySelector(heading);
    target.focus({ preventScroll: true });
    if (target === exerciseTitle) target.scrollIntoView({ block: "center" });
    else window.scrollTo(0, 0);
  }
}

form.addEventListener("change", updateSubmit);
form.addEventListener("submit", event => {
  event.preventDefault();
  const id = form.elements.portrait.value;
  if (!Object.hasOwn(portraits, id)) return;
  selected = { portrait: id, name: form.elements.heroName.value.trim() };
  try {
    localStorage.setItem(storageKey, JSON.stringify(selected));
  } catch {
    // The current selection remains available on this page.
  }
  location.hash = "character";
});

window.addEventListener("hashchange", () => showScreen(true));
showScreen();
