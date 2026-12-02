"use strict";

const savedList = document.querySelector("#saved-list");
const savedEmpty = document.querySelector("#saved-empty");
const savedTemplate = document.querySelector("#saved-card");
const savedStatus = document.querySelector("#saved-status");
const savedError = document.querySelector("#saved-error");

function renderSavedRecipes(progress) {
  renderTeachingBook(progress);
  const saved = dinnerRecipes
    .filter(recipe => Object.hasOwn(progress.savedRecipes, recipe.id))
    .sort((a, b) => progress.savedRecipes[b.id].savedAt.localeCompare(progress.savedRecipes[a.id].savedAt));
  const cards = saved.map(recipe => {
    const card = savedTemplate.content.firstElementChild.cloneNode(true);
    card.dataset.recipeId = recipe.id;
    card.querySelector("h2").textContent = recipe.title;
    const tools = progress.savedRecipes[recipe.id].tools;
    card.querySelector("p").textContent = `${recipe.minutes} мин · ${toolNames(tools)}`;
    card.querySelector("[data-saved-repeat]").setAttribute("aria-label", `Повторить «${recipe.title}»`);
    card.querySelector("[data-saved-remove]").setAttribute("aria-label", `Убрать из списка «${recipe.title}»`);
    return card;
  });
  savedList.replaceChildren(...cards);
  savedList.hidden = cards.length === 0;
  savedEmpty.hidden = cards.length !== 0;
  savedError.hidden = true;
}

savedList.addEventListener("click", async event => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  const card = button.closest("[data-recipe-id]");
  const { recipeId } = card.dataset;
  const title = card.querySelector("h2").textContent;
  const index = Array.from(savedList.children).indexOf(card);
  const repeating = button.hasAttribute("data-saved-repeat");
  const actions = card.querySelectorAll("button");
  for (const action of actions) action.disabled = true;
  savedError.hidden = true;
  try {
    const href = repeating ? await repeatDinnerRecipe(recipeId) : await removeSavedDinnerRecipe(recipeId);
    if (location.hash !== "#saved") return;
    if (href) {
      location.hash = href;
      return;
    }
    renderSavedRecipes(dinnerProgress());
    savedStatus.textContent = `«${title}» убрано из списка.`;
    const nextCard = savedList.children[Math.min(index, savedList.children.length - 1)];
    (nextCard?.querySelector("[data-saved-repeat]") || savedEmpty.querySelector("a")).focus();
  } catch {
    savedError.textContent = "Не удалось обновить проверенные блюда. Попробуй ещё раз.";
    savedError.hidden = false;
  } finally {
    for (const action of actions) action.disabled = false;
  }
});
