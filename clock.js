"use strict";

const timeLabel = document.querySelector("#clock-time");

const meals = {
  breakfast: { action: "Подобрать завтрак", categories: ["breakfast", "snack"] },
  lunch: { action: "Подобрать обед", categories: ["main", "side", "salad"] },
  dinner: { action: "Подобрать ужин", categories: ["main", "salad", "side"] },
  snack: { action: "Подобрать перекус", categories: ["snack", "dessert", "salad"] },
};

function mealKeyAt(now = new Date()) {
  const hour = now.getHours();
  if (hour >= 5 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 16) return "lunch";
  if (hour >= 16 && hour < 22) return "dinner";
  return "snack";
}

let clockTimer;
let displayedMeal;
let displayedDay;

function updateClock() {
  clearTimeout(clockTimer);
  const now = new Date();
  const label = [now.getHours(), now.getMinutes()].map(value => String(value).padStart(2, "0")).join(":");
  timeLabel.dateTime = label;
  if (timeLabel.textContent !== label) {
    timeLabel.textContent = label;
    timeLabel.setAttribute("aria-label", `Время устройства · ${label}`);
  }
  const key = mealKeyAt(now);
  const meal = meals[key];
  if (key !== displayedMeal) {
    const mealLabel = document.querySelector("#meal-link-text");
    mealLabel.textContent = meal.action;
    mealLabel.closest("a").href = key === "dinner" ? "#dinner/evening" : "#dinner";
    document.querySelector("#evening-meal-link").hidden = key === "dinner";
    if (location.hash === "#dinner") {
      document.querySelector("#meal-title-text").textContent = meal.action;
      document.title = `${meal.action} — Level Up`;
    }
    displayedMeal = key;
  }
  const day = now.toDateString();
  if (day !== displayedDay) {
    displayedDay = day;
    const roomDate = document.querySelector("#room-date");
    roomDate.dateTime = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    roomDate.textContent = now.toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
    window.dispatchEvent(new Event("levelup:daychange"));
  }
  clockTimer = setTimeout(updateClock, 60020 - now.getTime() % 60000);
}

window.addEventListener("focus", updateClock);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateClock();
});
updateClock();
