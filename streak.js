"use strict";

function activityByDay(history) {
  const days = new Map();
  for (const entry of history) {
    if (!entry.recipeId && !entry.workoutId) continue;
    const day = localCalendarDay(new Date(entry.completedAt));
    if (!Number.isFinite(day)) continue;
    const activity = days.get(day) ?? { cooked: false, trained: false };
    activity.cooked ||= Boolean(entry.recipeId);
    activity.trained ||= Boolean(entry.workoutId);
    days.set(day, activity);
  }
  return days;
}

function countStreak(days, today) {
  let day = days.has(today) ? today : today - 1;
  const last = day;
  while (days.has(day)) day -= 1;
  return last - day;
}

function streakDays(history, date = new Date()) {
  return countStreak(activityByDay(history), localCalendarDay(date));
}

function renderStreak(progress, date = new Date()) {
  const today = localCalendarDay(date);
  const days = activityByDay(progress.history);
  const streak = countStreak(days, today);
  const activityToday = days.get(today);
  const unit = { one: "день", few: "дня", many: "дней", other: "дня" }[streakPlural.select(streak)];
  document.querySelector("#streak-count").textContent = `${streak} ${unit} подряд`;
  document.querySelector("#streak-status").textContent = !activityToday ?
    "Приготовь блюдо или заверши тренировку, чтобы поддержать огонёк." :
    activityToday.cooked && activityToday.trained ? "Сегодня засчитаны готовка и тренировка." :
      activityToday.cooked ? "Сегодня огонёк поддержала готовка." : "Сегодня огонёк поддержала тренировка.";
  document.querySelector(".streak").dataset.active = String(Boolean(activityToday));

  const week = document.querySelector("#streak-week");
  week.replaceChildren(...Array.from({ length: 7 }, (_, index) => {
    const dateForDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 6 + index, 12);
    const activity = days.get(localCalendarDay(dateForDay));
    const item = document.createElement("li");
    const type = activity?.cooked && activity.trained ? "both" :
      activity?.cooked ? "cook" : activity?.trained ? "workout" : "none";
    item.dataset.activity = type;
    const label = { both: "готовка и тренировка", cook: "готовка", workout: "тренировка", none: "без отметки" }[type];
    const description = `${streakDateStyle.format(dateForDay)} — ${label}`;
    item.textContent = streakDayStyle.format(dateForDay);
    item.title = description;
    item.setAttribute("aria-label", description);
    if (index === 6) item.setAttribute("aria-current", "date");
    return item;
  }));
}

const streakPlural = new Intl.PluralRules("ru-RU");
const streakDateStyle = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" });
const streakDayStyle = new Intl.DateTimeFormat("ru-RU", { weekday: "short" });
