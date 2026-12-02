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

function validMeasure(value) {
  return Number.isFinite(value) && value > 0;
}

function characterFields(record = {}) {
  const name = value => typeof value === "string" ? value.trim().slice(0, 24) : "";
  return {
    name: name(record.name),
    petName: name(record.petName),
    heightCm: validMeasure(record.heightCm) ? record.heightCm : null,
    weightKg: validMeasure(record.weightKg) ? record.weightKg : null,
  };
}

function validCharacterRecord(record) {
  const validFields = value => value && typeof value === "object" && !Array.isArray(value) &&
    typeof value.name === "string" && value.name.length <= 24 &&
    (value.petName === undefined || (typeof value.petName === "string" && value.petName.length <= 24)) &&
    [value.heightCm, value.weightKg].every(number => number == null || validMeasure(number));
  if (!validFields(record) || !Object.hasOwn(portraits, record.portrait)) return false;
  return record.others === undefined || (record.others !== null && typeof record.others === "object" &&
    !Array.isArray(record.others) && Object.entries(record.others).every(([portrait, fields]) =>
      Object.hasOwn(portraits, portrait) && portrait !== record.portrait && validFields(fields)));
}

function loadCharacter() {
  const empty = { portrait: "", ...characterFields(), others: {} };
  try {
    const raw = localStorage.getItem(storageKey);
    if (Object.hasOwn(portraits, raw)) return { ...empty, portrait: raw };
    const saved = JSON.parse(raw);
    if (saved && Object.hasOwn(portraits, saved.portrait)) {
      const others = {};
      for (const id of Object.keys(portraits)) {
        const fields = saved.others?.[id];
        if (id !== saved.portrait && fields && typeof fields === "object") others[id] = characterFields(fields);
      }
      return { portrait: saved.portrait, ...characterFields(saved), others };
    }
  } catch {
    // Use an empty selection when the browser cannot read the save.
  }
  return empty;
}

let selected = loadCharacter();

function characterProfile(portrait) {
  return { portrait, ...characterFields(portrait === selected.portrait ? selected : selected.others[portrait]) };
}

function portraitPosition(index) {
  return `--portrait-x:${index % 3 * 50}%;--portrait-y:${Math.floor(index / 3) * 100}%`;
}

function renderHero(prefix, hero) {
  const image = document.querySelector(`#${prefix}-portrait`);
  image.style.cssText = portraitPosition(Object.keys(portraits).indexOf(hero.portrait));
  const apron = dinnerProgress().history.some(isCompletedLesson);
  image.classList.toggle("wears-apron", apron);
  image.setAttribute("aria-label", portraits[hero.portrait] + (apron ? ", в поварском фартуке" : ""));
  const name = document.querySelector(`#${prefix}-name`);
  name.textContent = hero.name;
  name.hidden = !hero.name;
}

form.querySelector("#portraits").innerHTML = Object.entries(portraits).map(([id, label], index) =>
  `<label class="portrait-card">
    <input type="radio" name="portrait" value="${id}" aria-label="${label}" required>
    <span class="portrait" style="${portraitPosition(index)}" aria-hidden="true"></span>
  </label>`).join("");

let editingPortrait = "";
const measureInputs = [form.elements.heroHeight, form.elements.heroWeight];
const formatMeasure = new Intl.NumberFormat("ru-RU", {useGrouping: false, maximumSignificantDigits: 21});

function measureValue(input) {
  const raw = input.value.trim();
  if (!raw) return null;
  return /^\d+(?:[.,]\d+)?$/.test(raw) ? Number(raw.replace(",", ".")) : NaN;
}

function validateMeasure(input) {
  const value = measureValue(input);
  input.setCustomValidity(value === null || validMeasure(value) ? "" : "Введи число больше нуля. Дробную часть можно отделить запятой.");
}

function showProfileFields(id, keepInputs = false) {
  editingPortrait = id;
  const fields = characterProfile(id);
  const pet = companions[id];
  if (!keepInputs) {
    form.elements.heroName.value = fields.name;
    form.elements.petName.value = fields.petName;
    form.elements.heroHeight.value = fields.heightCm === null ? "" : formatMeasure.format(fields.heightCm);
    form.elements.heroWeight.value = fields.weightKg === null ? "" : formatMeasure.format(fields.weightKg);
    measureInputs.forEach(validateMeasure);
  }
  const photo = document.querySelector("#profile-pet-image");
  const hint = document.querySelector("#profile-pet-default");
  photo.hidden = hint.hidden = !pet;
  if (pet) {
    photo.src = `assets/pets/${pet.art}.webp`;
    photo.alt = pet.animal;
    hint.textContent = `Имя по умолчанию — ${pet.name}.`;
  } else {
    photo.removeAttribute("src");
    photo.alt = hint.textContent = "";
  }
  form.elements.petName.placeholder = pet?.name ?? "Как зовут питомца?";
  submit.disabled = !id;
}

function showScreen(moveFocus = false) {
  const requested = location.hash.slice(1);
  const [screen, detail, argument, repeatId, exercise] = requested.split("/");
  if (screen === "dinner-result") refreshDinnerMatches();
  const heroRoutes = ["character", "basket", "stove", "dinner", "dinner-result", "recipe", "cook", "dinner-ready", "saved", "workouts", "workout", "progress"];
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
  const easyEvening = route === "dinner" && detail === "easy";
  const evening = route === "dinner" && (detail === "evening" || easyEvening);
  const weekView = route === "progress" && detail === "week";
  const skillsView = route === "saved" && detail === "skills";
  const meal = meals[evening ? "dinner" : mealKeyAt()];
  const requestedPage = screen === "dinner-result" && /^[1-9]\d*$/.test(detail || "") ? Number(detail) - 1 : 0;
  const page = Math.max(0, Math.min(requestedPage, pages.length - 1));
  const routeHash = route === "cook" ? dinnerCookingHref(detail, step + 1, attemptId).slice(1) :
    route === "recipe" && detail ? dinnerRecipeHref(detail, attemptId).slice(1) :
    route === "dinner-ready" ? `dinner-ready/${entry.id}` :
    route === "workouts" && workout ? `workouts/${workout.detail}` :
    route === "workout" ? workoutSessionHref(session, session.index).slice(1) :
    route === "dinner-result" ? resultRoute(page).slice(1) : evening ? `dinner/${detail}` :
    weekView ? "progress/week" : skillsView ? "saved/skills" : route;
  if (routeHash !== requested) history.replaceState(null, "", routeHash ? `#${routeHash}` : location.pathname + location.search);
  document.body.dataset.screen = ["cook", "dinner-ready"].includes(route) ? "recipe" : route || "welcome";
  welcome.hidden = Boolean(route);
  picker.hidden = route !== "start";
  today.hidden = route !== "character";
  document.querySelector("#basket").hidden = route !== "basket";
  dinner.hidden = route !== "dinner";
  dinnerResult.hidden = route !== "dinner-result";
  recipeScreen.hidden = route !== "recipe" && route !== "cook";
  document.querySelector("#saved").hidden = route !== "saved";
  document.querySelector("#workouts").hidden = route !== "workouts";
  document.querySelector("#progress").hidden = route !== "progress";
  workoutSessionScreen.hidden = route !== "workout";
  leaveExerciseClips(route);
  document.querySelector("#stove").hidden = route !== "stove";
  if (workoutConfirmation.open) workoutConfirmation.close();
  document.querySelector("#dinner-ready").hidden = route !== "dinner-ready";
  document.querySelector("#recipe-detail").hidden = route !== "recipe" || !attempt;
  document.querySelector("#recipe-back").hidden = route !== "recipe" || !attempt;
  document.querySelector("#recipe-unavailable").hidden = route !== "recipe" || Boolean(attempt);
  document.querySelector("#cooking-guide").hidden = route !== "cook";
  if (route !== "cook") cookingArt.pause();
  document.querySelector("#cooking-recipe").hidden = route !== "cook";
  document.querySelector(".header").hidden = route === "dinner-result" && pages.length > 0;
  document.querySelector("#app-clock").hidden = !heroRoutes.includes(route);
  const screens = {
    basket: ["#basket-title", "Одна корзина на два ужина — Level Up"],
    "": ["#welcome-title", "Level Up"],
    start: ["#picker-title", "Выбор персонажа — Level Up"],
    stove: ["#stove-title", "Плита по очереди — Level Up"],
    character: ["#character-title", "Моя комната — Level Up"],
    dinner: ["#dinner-title", `${meal.action} — Level Up`],
    "dinner-result": ["#dinner-result-title", "Результат подбора — Level Up"],
    recipe: ["#recipe-title", "Рецепт — Level Up"],
    cook: ["#cooking-step-title", "Приготовление — Level Up"],
    "dinner-ready": ["#dinner-ready-title", "Ужин готов — Level Up"],
    saved: skillsView ? ["#teach-book-title", "Моя кулинарная книга — Level Up"] : ["#saved-title", "Проверенные — Level Up"],
    workouts: [workout ? "#workout-result-title" : "#workouts-title", "Тренировки — Level Up"],
    progress: weekView ? ["#weekly-title", "Моя неделя — Level Up"] : ["#progress-title", "Мой прогресс — Level Up"],
    workout: [session && activeWorkout?.id === session.id ? "#workout-exercise-title" : "#workout-session-title", "Тренировка — Level Up"],
  };
  const [heading, title] = screens[route];
  document.title = title;

  setDinnerAttempt(route === "recipe" || route === "cook" ? attempt : null, progress);
  if (route === "basket") renderBasket();
  if (route !== "workout") activeWorkout = null;
  if (route === "character") {
    renderHero("chosen", selected);
    renderDailyToday(progress);
    renderDoorNote(progress);
    renderDinnerInvites(progress);
  } else if (route === "progress") {
    renderProgress(progress, selected);
    renderDailyCalendar(progress);
  } else if (route === "start") {
    form.elements.portrait.value = selected.portrait;
    showProfileFields(selected.portrait);
    const back = document.querySelector("#picker-back");
    back.href = selected.portrait ? "#character" : "#";
    back.textContent = selected.portrait ? "← В комнату" : "← К приветствию";
    document.querySelector("#picker-heading").textContent = selected.portrait ? "Персонаж и питомец" : "Выбери персонажа";
    document.querySelector("#picker-submit-label").textContent = selected.portrait ? "Сохранить" : "Выбрать";
  } else if (route === "stove") {
    renderStovePlanner();
  } else if (route === "dinner") {
    document.querySelector("#meal-title-text").textContent = easyEvening ? "Лёгкий вечер" : meal.action;
    document.querySelector("#easy-form-help").hidden = !easyEvening;
    const modeLink = document.querySelector("#easy-mode-link");
    modeLink.textContent = easyEvening ? "Обычный подбор ужина" : "Сил мало";
    modeLink.href = easyEvening ? "#dinner/evening" : "#dinner/easy";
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

  if (moveFocus || weekView || skillsView) {
    const target = document.querySelector(heading);
    target.focus({ preventScroll: true });
    if (weekView || skillsView) target.scrollIntoView({ block: "start" });
    else if (target === exerciseTitle) target.scrollIntoView({ block: "center" });
    else window.scrollTo(0, 0);
  }
}

form.addEventListener("change", event => {
  if (event.target.name === "portrait") showProfileFields(event.target.value, !editingPortrait);
});
for (const input of measureInputs) input.addEventListener("input", () => validateMeasure(input));
form.addEventListener("submit", event => {
  event.preventDefault();
  const id = form.elements.portrait.value;
  measureInputs.forEach(validateMeasure);
  if (!Object.hasOwn(portraits, id) || !form.reportValidity()) return;
  const stored = loadCharacter();
  const previous = stored.portrait ? stored : selected;
  const others = { ...previous.others };
  if (previous.portrait && previous.portrait !== id) others[previous.portrait] = characterFields(previous);
  delete others[id];
  selected = {
    portrait: id, ...characterFields({
      name: form.elements.heroName.value, petName: form.elements.petName.value,
      heightCm: measureValue(form.elements.heroHeight), weightKg: measureValue(form.elements.heroWeight),
    }), others,
  };
  try {
    localStorage.setItem(storageKey, JSON.stringify(selected));
  } catch {
    // The current selection remains available on this page.
  }
  location.hash = "character";
});

window.addEventListener("hashchange", () => showScreen(true));
if (!location.hash && selected.portrait) history.replaceState(null, "", "#character");
refreshDinnerMatches();
showScreen();
