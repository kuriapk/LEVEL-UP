"use strict";

const weeklyGoalSelect = document.querySelector("#weekly-goal");
const weeklyStatus = document.querySelector("#weekly-goal-status");
const weeklyDateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric", month: "long", timeZone: "UTC",
});
const weeklyDayLabels = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];

function firstDayOfWeek(date) {
  return localCalendarDay(date) - (date.getDay() + 6) % 7;
}

function validWeeklyGoal(goal) {
  return Boolean(goal && Number.isSafeInteger(goal.weekStart) &&
    Number.isInteger(goal.meals) && goal.meals >= 1 && goal.meals <= 7);
}

function renderWeeklyReport(progress, now = new Date()) {
  const firstDay = firstDayOfWeek(now);
  const today = localCalendarDay(now);
  const days = weeklyDayLabels.map(() => ({ meals: 0, workouts: 0 }));
  for (const entry of progress.history) {
    const day = localCalendarDay(new Date(entry.completedAt));
    if (!(day >= firstDay && day <= today)) continue;
    if (entry.recipeId) days[day - firstDay].meals += 1;
    if (entry.workoutId) days[day - firstDay].workouts += 1;
  }
  const meals = days.reduce((sum, day) => sum + day.meals, 0);
  const workouts = days.reduce((sum, day) => sum + day.workouts, 0);
  const saved = Object.values(progress.savedRecipes).filter(entry => {
    const day = localCalendarDay(new Date(entry.savedAt));
    return day >= firstDay && day <= today;
  }).length;
  const formatDay = day => weeklyDateFormat.format(new Date(day * 86400000));
  document.querySelector("#weekly-dates").textContent = weeklyDateFormat.formatRange(
    new Date(firstDay * 86400000), new Date((firstDay + 6) * 86400000));
  document.querySelector("#weekly-meals").textContent = meals;
  document.querySelector("#weekly-workouts").textContent = workouts;
  document.querySelector("#weekly-saved").textContent = saved;
  document.querySelector("#weekly-days").replaceChildren(...days.map((day, index) => {
    const item = document.createElement("li");
    const date = firstDay + index;
    const active = day.meals + day.workouts > 0;
    item.textContent = weeklyDayLabels[index];
    item.classList.toggle("weekly-active", active);
    if (date === today) item.setAttribute("aria-current", "date");
    const info = active ? `готовок — ${day.meals}, тренировок — ${day.workouts}` :
      date > today ? "впереди" : "без отметок";
    item.title = `${formatDay(date)}, ${info}`;
    item.setAttribute("aria-label", item.title);
    return item;
  }));
  const goal = progress.weeklyGoal;
  const target = validWeeklyGoal(goal) && goal.weekStart === firstDay ? goal.meals : 0;
  weeklyGoalSelect.value = String(target);
  weeklyStatus.textContent = target ? `${meals >= target ? "Цель выполнена!" : "На пути к цели."} Готовок за неделю — ${meals} из ${target}.` : "";
}

weeklyGoalSelect.addEventListener("change", async () => {
  const meals = Number(weeklyGoalSelect.value);
  weeklyGoalSelect.disabled = true;
  try {
    await updateProgress(progress => {
      if (meals) progress.weeklyGoal = { weekStart: firstDayOfWeek(new Date()), meals };
      else delete progress.weeklyGoal;
      return { changed: true };
    });
    renderWeeklyReport(dinnerProgress());
    if (!meals) weeklyStatus.textContent = "Цель на эту неделю снята.";
  } catch {
    renderWeeklyReport(dinnerProgress());
    weeklyStatus.textContent = "Не удалось сохранить цель. Выбери её ещё раз.";
  } finally {
    weeklyGoalSelect.disabled = false;
  }
});

function refreshWeeklyReport() {
  if (!document.querySelector("#progress").hidden) renderWeeklyReport(dinnerProgress());
}

window.addEventListener("levelup:daychange", refreshWeeklyReport);
window.addEventListener("storage", event => {
  if (event.key === dinnerProgressKey || event.key === null) refreshWeeklyReport();
});
