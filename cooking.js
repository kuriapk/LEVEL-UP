"use strict";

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
const cookingMediaError = document.querySelector("#cooking-media-error");
let motionPaused = motionPreference.matches;

function recipeStepVideo(recipe, index, tools) {
  const action = recipe.steps[index][0];
  const toolSpecific = recipe.toolOptions.length > 1 && (action === "boil" || action === "toast");
  const suffix = toolSpecific ? "-" + (tools[0] ?? recipe.toolOptions[0][0]) : "";
  const number = String(index + 1).padStart(2, "0");
  return `assets/recipe-motion/${recipe.id}/${number}${suffix}.mp4`;
}

function updateCookingMotion() {
  cookingMotion.textContent = motionPaused ? "Включить анимацию" : "Пауза анимации";
  if (motionPaused || document.hidden || !location.hash.startsWith("#cook/")) {
    cookingArt.pause();
    return;
  }
  const source = cookingArt.src;
  cookingArt.play().catch(error => {
    if (error.name === "NotAllowedError" && cookingArt.src === source && cookingArt.paused) {
      motionPaused = true;
      cookingMotion.textContent = "Включить анимацию";
    }
  });
}

cookingArt.addEventListener("error", () => {
  if (!cookingArt.error) return;
  cookingMediaError.hidden = false;
  cookingMotion.hidden = true;
});
document.addEventListener("visibilitychange", updateCookingMotion);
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
  renderCookingContextTip(recipe, tools, animation, index);

  const temperature = document.querySelector("#cooking-temperature");
  // Append the readiness check to the last heat step even if a serving step follows it.
  const heatActions = ["bake", "fry", "microwave", "multicook", "simmer", "toast"];
  const lastHeat = recipe.steps.findLastIndex(step => heatActions.includes(describeCookingStep(step, tools).animation));
  temperature.textContent = recipe.temperature || "";
  temperature.hidden = !recipe.temperature || index !== lastHeat;

  const source = recipeStepVideo(recipe, index, tools);
  if (cookingArt.getAttribute("src") !== source || cookingArt.error) {
    cookingMediaError.hidden = true;
    cookingMotion.hidden = false;
    cookingArt.src = source;
  }
  cookingArt.setAttribute("aria-label", `${recipe.title}. Анимация шага ${index + 1}.`);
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
