"use strict";

const cookingFrames = {
  prep: [1, 0], cut: [1, 1], mix: [1, 2],
  assemble: [2, 0], fry: [2, 1], simmer: [2, 2],
  pour: [3, 0], microwave: [3, 1], bake: [3, 2],
  multicook: [4, 0], toast: [4, 1], serve: [4, 2],
};
const cookingHeat = {
  stove: "simmer",
  kettle: "pour",
  microwave: "microwave",
  oven: "bake",
  multicooker: "multicook",
};

function describeCookingStep([action, minutes, instruction], tools) {
  const oven = tools.includes("oven");
  let animation = action;
  if (action === "heat" || action === "boil") {
    animation = cookingHeat[tools[0]];
  } else if (action === "toast" && oven) {
    animation = "bake";
  }
  if (action === "boil") {
    instruction = instruction.replace("выбранным способом", tools.includes("kettle") ? "в чайнике" : "в кастрюле на плите");
  }
  if (instruction.includes("{{toast}}")) {
    instruction = instruction.replace("{{toast}}", oven
      ? "Разогрей духовку до 180 °C и подсуши ломтики на противне, перевернув один раз."
      : "Прогрей ломтики на сухой сковороде, перевернув после подрумянивания первой стороны.");
  }
  return { animation, minutes, instruction };
}

const cookingMotion = document.querySelector("#cooking-motion");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const cookingArt = document.querySelector("#cooking-animation");
let motionPaused = motionPreference.matches;

function updateCookingMotion() {
  cookingArt.style.animationPlayState = motionPaused ? "paused" : "running";
  cookingMotion.textContent = motionPaused ? "Включить анимацию" : "Пауза анимации";
}

cookingMotion.addEventListener("click", () => {
  motionPaused = !motionPaused;
  updateCookingMotion();
});
motionPreference.addEventListener("change", event => {
  motionPaused = event.matches;
  updateCookingMotion();
});

function renderCookingStep({ recipe, tools }, index, attemptId = recipe.id) {
  const { animation, minutes, instruction } = describeCookingStep(recipe.steps[index], tools);
  const recipeHref = dinnerRecipeHref(recipe.id, attemptId);
  const last = index === recipe.steps.length - 1;

  document.querySelector("#recipe-title").textContent = recipe.title;
  document.querySelector("#cooking-step-title").textContent = `Шаг ${index + 1} из ${recipe.steps.length} · ≈ ${minutes} мин`;
  document.querySelector("#cooking-step-instruction").textContent = instruction;

  const temperature = document.querySelector("#cooking-temperature");
  // Append the readiness check to the last heat step even if a serving step follows it.
  const heatActions = ["bake", "fry", "microwave", "multicook", "simmer", "toast"];
  const lastHeat = recipe.steps.findLastIndex(step => heatActions.includes(describeCookingStep(step, tools).animation));
  temperature.textContent = recipe.temperature || "";
  temperature.hidden = !recipe.temperature || index !== lastHeat;

  const [sheet, row] = cookingFrames[animation];
  const frame = document.createElement("div");
  frame.className = "cooking-frames";
  frame.style.setProperty("--sheet", `url("assets/cooking-${sheet}.webp")`);
  frame.style.setProperty("--row", `${row * 50}%`);
  frame.style.setProperty("--cycles", minutes * 30);
  cookingArt.replaceChildren(frame);
  updateCookingMotion();

  fillList(document.querySelector("#cooking-ingredients"), recipe.ingredients.map(({ name, quantity }) => `${name} — ${quantity}`));
  const previous = document.querySelector("#cooking-previous");
  previous.hidden = index === 0;
  previous.href = index === 0 ? recipeHref : dinnerCookingHref(recipe.id, index, attemptId);
  const next = document.querySelector("#cooking-next");
  next.href = last ? recipeHref : dinnerCookingHref(recipe.id, index + 2, attemptId);
  next.hidden = last;
  document.querySelector("#cooking-mark-ready").hidden = !last;
  const back = document.querySelector("#cooking-recipe");
  back.href = recipeHref;
  back.hidden = false;
}
