"use strict";

const workoutSessionScreen = document.querySelector("#workout-session");
const exerciseTitle = document.querySelector("#workout-exercise-title");
const workoutSave = document.querySelector("#workout-save");
const workoutComplete = document.querySelector("#workout-complete");
const workoutConfirmation = document.querySelector("#workout-confirm");
const workoutConfirmationForm = document.querySelector("#workout-confirm-form");
let activeWorkout = null;

function workoutSessionHref(session, index = 0) {
  return `#workout/${session.plan.id}/${session.place}/${session.id}/${index + 1}`;
}

function getWorkoutSession(planId, place, id, requestedStep) {
  const plan = workoutPlans.find(item => item.id === planId);
  if (!plan || !Object.hasOwn(workoutPlaces, place) || !/^workout-[0-9a-f-]{36}$/.test(id)) return null;
  const step = Number(requestedStep);
  const index = Number.isInteger(step) && step >= 1 && step <= plan.exercises.length ? step - 1 : 0;
  return { plan, place, id, index };
}

for (const action of [workoutOpen, workoutRepeat]) {
  action.addEventListener("click", () => {
    location.hash = workoutSessionHref({
      plan: { id: action.dataset.plan },
      place: submittedWorkout.place,
      id: `workout-${newActivityId()}`,
    });
  });
}

function showWorkoutStatus(session, progress) {
  const saved = Object.hasOwn(progress.savedWorkouts ?? {}, session.plan.id);
  workoutSave.hidden = saved;
  document.querySelector("#workout-plan-saved").hidden = !saved;
  const entry = progress.history.find(item => item.id === session.id && item.workoutId === session.plan.id);
  const status = document.querySelector("#workout-completed");
  workoutComplete.hidden = Boolean(entry);
  status.hidden = !entry;
  status.textContent = entry ? `Тренировка завершена. +${entry.xp} XP · всего ${progress.xp} XP` : "";
}

function renderWorkoutSession(session, progress) {
  activeWorkout = session;
  document.querySelector("#workout-save-error").hidden = true;
  const { plan, index, place } = session;
  document.querySelector("#workout-session-title").textContent = plan.title;
  document.querySelector("#workout-plan-time").textContent = `${plan.minutes} мин`;
  document.querySelector("#workout-plan-place").textContent = workoutPlaces[place];
  document.querySelector("#workout-plan-gear").textContent = workoutGear[plan.gear];
  document.querySelector("#workout-plan-level").textContent = workoutLevels[plan.level];
  document.querySelector("#workout-warmup").textContent = `Разминка · ${plan.warmup} мин спокойной ходьбы и мягких движений.`;
  document.querySelector("#workout-interval").textContent =
    `${plan.rounds} ${plan.rounds === 1 ? "круг" : "круга"} · ${plan.work} сек движения и ${60 - plan.work} сек паузы на упражнение.`;

  const exercises = plan.exercises.map(id => workoutExercises.get(id));
  const list = document.querySelector("#workout-exercises");
  list.replaceChildren(...exercises.map((exercise, position) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = workoutSessionHref(session, position);
    link.textContent = exercise.title;
    if (position === index) link.setAttribute("aria-current", "step");
    item.append(link);
    return item;
  }));

  const exercise = exercises[index];
  exerciseTitle.textContent = `${index + 1} из ${exercises.length} · ${exercise.title}`;
  document.querySelector("#workout-exercise-cue").textContent = exercise.cue;
  showExerciseClip(exercise, selected.portrait);
  const requirements = document.querySelector("#workout-exercise-requirements");
  requirements.textContent = exercise.requirements || "";
  requirements.hidden = !exercise.requirements;
  const previous = document.querySelector("#workout-previous");
  previous.hidden = index === 0;
  previous.href = workoutSessionHref(session, index - 1);
  const next = document.querySelector("#workout-next");
  next.hidden = index === exercises.length - 1;
  next.href = workoutSessionHref(session, index + 1);
  renderContextTip("workout-context-tip", index === 0 ? "workoutStart" : index === 1 ? "workoutRest" : null,
    next.hidden ? "workout-exercise-title" : "workout-next");
  document.querySelector("#workout-back").href = submittedWorkout ? `#workouts/${plan.id}` : "#workouts";

  showWorkoutStatus(session, progress);
}

workoutSave.addEventListener("click", async () => {
  const { plan, place } = activeWorkout;
  const route = location.hash;
  workoutSave.disabled = true;
  const error = document.querySelector("#workout-save-error");
  error.hidden = true;
  try {
    await updateProgress(progress => {
      progress.savedWorkouts ??= {};
      if (Object.hasOwn(progress.savedWorkouts, plan.id)) return { changed: false };
      progress.savedWorkouts[plan.id] = { place, savedAt: new Date().toISOString() };
      return { changed: true };
    });
    if (location.hash === route) {
      showWorkoutStatus(activeWorkout, dinnerProgress());
      document.querySelector("#workout-plan-saved").focus();
    }
  } catch {
    error.textContent = "Не удалось сохранить тренировку. Попробуй ещё раз.";
    error.hidden = false;
  } finally {
    workoutSave.disabled = false;
  }
});

workoutComplete.addEventListener("click", () => {
  document.querySelector("#workout-confirm-error").hidden = true;
  workoutConfirmation.showModal();
});
document.querySelector("#workout-confirm-cancel").addEventListener("click", () => workoutConfirmation.close());
workoutConfirmationForm.addEventListener("submit", async event => {
  event.preventDefault();
  const button = workoutConfirmationForm.querySelector('[type="submit"]');
  if (button.disabled) return;
  const { id, plan, place } = activeWorkout;
  const route = location.hash;
  button.disabled = true;
  try {
    await completeActivity(id, { workoutId: plan.id, place });
    if (location.hash === route) {
      workoutConfirmation.close();
      showWorkoutStatus(activeWorkout, dinnerProgress());
      document.querySelector("#workout-completed").focus();
    }
  } catch {
    const error = document.querySelector("#workout-confirm-error");
    error.textContent = "Не удалось записать тренировку. Попробуй ещё раз.";
    error.hidden = false;
  } finally {
    button.disabled = false;
  }
});
