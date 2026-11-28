"use strict";

const timeLabel = document.querySelector("#clock-time");

const meals = {
  breakfast: { action: "Подобрать завтрак", reply: "Доброе утро! Давай подберём завтрак", categories: ["breakfast", "snack"] },
  lunch: { action: "Подобрать обед", reply: "Время обеда. Давай подберём что-нибудь вкусное", categories: ["main", "side", "salad"] },
  dinner: { action: "Подобрать ужин", reply: "После пар? Давай подберём ужин", categories: ["main", "salad", "side"] },
  snack: { action: "Подобрать перекус", reply: "Хочется перекусить? Давай подберём что-нибудь простое", categories: ["snack", "dessert", "salad"] },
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
    document.querySelector("#meal-reply").textContent = meal.reply;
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
  clockTimer = setTimeout(updateClock, 60020 - now.getTime() % 60000);
}

window.addEventListener("focus", updateClock);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateClock();
});
updateClock();
