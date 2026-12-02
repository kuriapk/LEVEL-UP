"use strict";

const workoutSettingsKey = "level-up-next.workouts.v1";
const workoutForm = document.querySelector("#workout-form");
const workoutResult = document.querySelector("#workout-result");
const workoutResultTitle = document.querySelector("#workout-result-title");
const workoutOpen = document.querySelector("#workout-open");
const workoutRepeat = document.querySelector("#workout-repeat");
const defaultWorkoutSettings = { minutes: 20, place: "home", gearByPlace: { home: [], outdoor: [] } };

function normalizeWorkoutGear(value) {
  const saved = Array.isArray(value) ? value : [value];
  return Object.keys(workoutGear).filter(gear => gear !== "none" && saved.includes(gear));
}

function readWorkoutSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(workoutSettingsKey));
    if (!saved || !Number.isInteger(saved.minutes) || saved.minutes < 1 || saved.minutes > 1440) return null;
    const place = Object.hasOwn(workoutPlaces, saved.place) ? saved.place : defaultWorkoutSettings.place;
    const gearByPlace = Object.fromEntries(Object.keys(workoutPlaces).map(location =>
      [location, normalizeWorkoutGear(saved.gearByPlace?.[location])]));
    return { minutes: saved.minutes, place, gearByPlace };
  } catch {
    return null;
  }
}

let submittedWorkout = readWorkoutSettings();
const initialWorkout = submittedWorkout || defaultWorkoutSettings;
const gearByPlace = { ...initialWorkout.gearByPlace };

for (const [container, name, options, type] of [
  ["#workout-places", "place", workoutPlaces, "radio"],
  ["#workout-gear", "gear", workoutGear, "checkbox"],
]) {
  workoutForm.querySelector(container).innerHTML = Object.entries(options).map(([value, label]) =>
    `<label><input type="${type}" name="${name}" value="${value}"${name === "place" ? " required" : ""}> ${label}</label>`,
  ).join("");
}
const workoutGearInputs = [...workoutForm.querySelectorAll('input[name="gear"]')];

function selectedWorkoutGear() {
  return workoutGearInputs.filter(input => input.checked && input.value !== "none").map(input => input.value);
}

function showWorkoutGear(gear) {
  for (const input of workoutGearInputs) {
    input.checked = input.value === "none" ? gear.length === 0 : gear.includes(input.value);
  }
}

workoutForm.elements.minutes.value = initialWorkout.minutes;
workoutForm.elements.place.value = initialWorkout.place;
showWorkoutGear(gearByPlace[initialWorkout.place]);

workoutForm.addEventListener("change", ({ target }) => {
  const place = workoutForm.elements.place.value;
  if (target.name === "gear") {
    gearByPlace[place] = target.value === "none" ? [] : selectedWorkoutGear();
  }
  if (target.name === "place" || target.name === "gear") showWorkoutGear(gearByPlace[place]);
});

workoutForm.addEventListener("submit", event => {
  event.preventDefault();
  const place = workoutForm.elements.place.value;
  submittedWorkout = {
    minutes: workoutForm.elements.minutes.valueAsNumber,
    place,
    gearByPlace: { ...gearByPlace, [place]: selectedWorkoutGear() },
  };
  try {
    localStorage.setItem(workoutSettingsKey, JSON.stringify(submittedWorkout));
  } catch {
    // The submitted conditions remain available on this page.
  }
  location.hash = "workouts/result";
});

function matchWorkouts(settings) {
  const gear = settings.gearByPlace[settings.place];
  return workoutPlans
    .filter(plan => plan.minutes <= settings.minutes && (plan.gear === "none" || gear.includes(plan.gear)))
    .sort((a, b) => Number(a.gear === "none") - Number(b.gear === "none") || a.minutes - b.minutes);
}

function getWorkoutResult(detail) {
  if (!detail || !submittedWorkout) return null;
  const plans = matchWorkouts(submittedWorkout);
  const requested = plans.findIndex(plan => plan.id === detail);
  const index = Math.max(0, requested);
  return {
    plans,
    index,
    detail: requested < 0 ? "result" : plans[index].id,
  };
}

function workoutSuggestion(settings) {
  const eligible = matchWorkouts({ ...settings, minutes: Infinity });
  const first = eligible.find(plan => plan.gear === "none");
  const equipped = eligible.find(plan => plan.gear !== "none");
  const suggestion = `Выбери ${first.minutes} мин, чтобы подошла тренировка «${first.title}» без инвентаря.`;
  return equipped ? `${suggestion} Для варианта «${equipped.title}» понадобится ${equipped.minutes} мин.` : suggestion;
}

function renderWorkouts(result, savedWorkouts) {
  workoutForm.hidden = Boolean(result);
  workoutResult.hidden = !result;
  if (!result) return;

  const { plans, index } = result;
  const plan = plans[index];
  workoutResultTitle.textContent = plan ? plan.title : "Пока нет подходящей тренировки";
  document.querySelector("#workout-facts").hidden = !plan;
  document.querySelector("#workout-result-actions").hidden = !plan;
  const note = document.querySelector("#workout-result-note");
  const alternative = document.querySelector("#workout-alternative");
  alternative.hidden = plans.length < 2;
  if (plans.length > 1) alternative.href = `#workouts/${plans[(index + 1) % plans.length].id}`;

  const offered = plans.filter(item => Object.hasOwn(savedWorkouts, item.id)).sort((a, b) =>
    (savedWorkouts[b.id]?.savedAt || "").localeCompare(savedWorkouts[a.id]?.savedAt || ""),
  )[0];
  const chosenSaved = plan && Object.hasOwn(savedWorkouts, plan.id);
  workoutOpen.hidden = !plan;
  if (plan) {
    workoutOpen.dataset.plan = plan.id;
    workoutOpen.textContent = chosenSaved ? "Повторить" : "Открыть план";
  }
  document.querySelector("#workout-saved-tag").hidden = !chosenSaved;
  document.querySelector("#workout-saved-offer").hidden = !offered || Boolean(chosenSaved);
  if (offered) {
    document.querySelector("#workout-saved-name").textContent = `Можно повторить «${offered.title}» · ${offered.minutes} мин`;
    workoutRepeat.dataset.plan = offered.id;
  }

  if (!plan) {
    note.textContent = workoutSuggestion(submittedWorkout);
    return;
  }
  document.querySelector("#workout-result-time").textContent = `${plan.minutes} мин`;
  document.querySelector("#workout-result-place").textContent = workoutPlaces[submittedWorkout.place];
  document.querySelector("#workout-result-gear").textContent = workoutGear[plan.gear];
  document.querySelector("#workout-result-level").textContent = workoutLevels[plan.level];

  const requirements = [...new Set(plan.exercises.map(id => workoutExercises.get(id).requirements).filter(Boolean))];
  note.textContent = ["Время включает разминку и паузы.", ...requirements.map(text => `${text}.`)].join(" ");
}
