"use strict";

const contextTipsKey = "level-up-next.context-tips.v1";
const dismissedContextTips = new Set();
const heroContextTips = {
  recipe: "Достань продукты и посуду заранее. Тогда во время готовки всё будет под рукой.",
  repeat: "Загляни в список продуктов и перечитай шаг, который в прошлый раз оказался самым сложным.",
  prep: "Освободи часть столешницы для продуктов, которые нужны на первом шаге.",
  cut: "Поставь рядом миску для нарезанных продуктов, чтобы на доске оставалось место.",
  mix: "Мерная ложка под рукой пригодится, если ингредиенты нужно добавлять понемногу.",
  heat: "Если на шаге нужно выдержать время, поставь таймер на телефоне.",
  serve: "Если готовишь на несколько человек, поставь нужное количество тарелок до подачи.",
  save: "Если захочешь приготовить это блюдо снова, сохрани рецепт в «Проверенные».",
  finished: "Если один из шагов занял больше времени, в следующий раз перечитай его перед началом.",
  workoutStart: "Перед началом положи нужный инвентарь рядом и освободи место для движения.",
  workoutRest: "Во время паузы открой следующее упражнение и проверь, нужна ли для него опора.",
};

const cookingTipByAction = {
  prep: "prep",
  cut: "cut",
  mix: "mix",
  assemble: "mix",
  fry: "heat",
  simmer: "heat",
  pour: "heat",
  microwave: "heat",
  bake: "heat",
  multicook: "heat",
  toast: "heat",
  serve: "serve",
};

function readDismissedContextTips() {
  try {
    const saved = JSON.parse(localStorage.getItem(contextTipsKey));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function renderContextTip(id, tip, nextFocus) {
  const panel = document.getElementById(id);
  if (!panel) return;
  const pet = companionFor(selected);
  const petLine = pet && { recipe: "recipe", workoutStart: "workout", finished: "finish" }[tip];
  const text = petLine ? pet[petLine] : heroContextTips[tip];
  if (!text || dismissedContextTips.has(tip) || readDismissedContextTips().includes(tip)) {
    if (speakingTip && panel.contains(speakingTip.button)) stopCompanionSpeech();
    panel.hidden = true;
    return;
  }

  const clip = petLine ? `pet-${pet.art}-${petLine}` : `tip-${tip}`;
  const key = `${pet?.art}/${pet?.name}/${clip}/${nextFocus}`;
  if (!panel.hidden && panel.dataset.voiceTip === key) {
    playCompanionSpeech(clip, pet, panel.querySelector(".companion-listen"), panel.querySelector(".companion-voice-status"), true);
    return;
  }
  if (speakingTip && panel.contains(speakingTip.button)) stopCompanionSpeech();
  panel.dataset.voiceTip = key;
  const copy = document.createElement("p");
  copy.className = "context-tip-copy";
  const label = document.createElement("strong");
  label.textContent = pet?.name ?? "Совет";
  copy.append(label, text);

  const dismiss = document.createElement("button");
  dismiss.className = "context-tip-dismiss";
  dismiss.type = "button";
  dismiss.textContent = "Скрыть совет";
  dismiss.addEventListener("click", () => {
    dismissedContextTips.add(tip);
    try {
      localStorage.setItem(contextTipsKey, JSON.stringify([...new Set([
        ...readDismissedContextTips(), ...dismissedContextTips,
      ])]));
    } catch {
      // The tip still stays hidden in the current page when storage is unavailable.
    }
    panel.hidden = true;
    if (speakingTip && panel.contains(speakingTip.button)) stopCompanionSpeech();
    document.getElementById(nextFocus)?.focus({ preventScroll: true });
  });

  const speech = document.createElement("div");
  speech.className = "companion-context";
  if (pet) speech.append(companionImage(pet));
  speech.append(copy);
  panel.setAttribute("aria-label", pet ? `Совет питомца ${pet.name}` : "Совет");
  const actions = document.createElement("div");
  actions.className = "companion-voice-actions";
  const listen = document.createElement("button");
  listen.type = "button";
  listen.className = "companion-listen";
  listen.textContent = "Послушать";
  const status = document.createElement("p");
  status.className = "companion-voice-status";
  status.setAttribute("role", "status");
  status.hidden = true;
  listen.addEventListener("click", () => playCompanionSpeech(clip, pet, listen, status));
  actions.append(listen, dismiss);
  panel.replaceChildren(speech, actions, status);
  panel.hidden = false;
  playCompanionSpeech(clip, pet, listen, status, true);
}

function renderRecipeContextTip(recipe, attemptId = recipe.id) {
  renderContextTip("recipe-context-tip", attemptId.startsWith("repeat-") ? "repeat" : "recipe", "recipe-cook");
}

function renderCookingContextTip(recipe, tools, animation, index) {
  const tip = cookingTipByAction[animation];
  const alreadyShown = recipe.steps.slice(0, index).some(step =>
    cookingTipByAction[describeCookingStep(step, tools).animation] === tip);
  const finished = index === recipe.steps.length - 1;
  renderContextTip("cooking-context-tip", alreadyShown ? null : tip, finished ? "cooking-mark-ready" : "cooking-next");
}

function renderReadyContextTip(entry, progress) {
  const saved = Object.hasOwn(progress.savedRecipes, entry.recipeId);
  renderContextTip("ready-context-tip", saved ? "finished" : "save", saved ? "dinner-ready-repeat" : "dinner-ready-save");
}
