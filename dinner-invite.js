"use strict";

const inviteField = id => document.getElementById("invite-" + id);
const inviteDialog = inviteField("dialog");
let inviteDraft;

function validDinnerInvite(invite) {
  const recipe = dinnerRecipes.find(item => item.id === invite?.recipeId);
  return Boolean(recipe && typeof invite.id === "string" && /^[0-9a-f-]{36}$/.test(invite.id) &&
    typeof invite.attempt === "string" && typeof invite.time === "string" &&
    /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(invite.time) && validPlanDate(invite.time.slice(0, 10)) &&
    [invite.host, invite.guest].every(value => typeof value === "string" && value.trim() && value.length <= 140) &&
    Array.isArray(invite.food) && invite.food.length === recipe.ingredients.length &&
    invite.food.every(person => person === "host" || person === "guest") &&
    ["", "together", "missed"].includes(invite.outcome));
}

function inviteWhen(time) {
  return new Date(time).toLocaleString("ru-RU", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function quantityForInvite(quantity, servings) {
  if (servings !== 1) return quantity;
  const [amount, ...unit] = quantity.trim().replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g, "$1").split(/\s+/);
  const fractions = { "¼": 0.25, "½": 0.5, "¾": 0.75 };
  const ratio = /^(\d+)\/(\d+)$/.exec(amount);
  if (ratio && Number(ratio[2]) > 0) return [formatAmount.format(2 * Number(ratio[1]) / Number(ratio[2])), ...unit].join(" ");
  const match = /^(\d+(?:[.,]\d+)?)?([¼½¾])?$/.exec(amount);
  if (!match || !amount) return quantity;
  const whole = Number((match[1] || "0").replace(",", "."));
  const result = 2 * (whole + (fractions[match[2]] || 0));
  return [formatAmount.format(result), ...unit].join(" ");
}

function invitePortionNote(recipe) {
  return recipe.servings === 1 ?
    "На двоих — 2 порции. Продукты рассчитаны вдвойне. Шаги рецепта даны на одну порцию. Если посуда мала, приготовьте в два захода и заложите дополнительное время." :
    `Порций по рецепту — ${recipe.servings}.`;
}

function inviteLines(invite) {
  const recipe = dinnerRecipes.find(item => item.id === invite.recipeId);
  const food = person => recipe.ingredients.filter((_, i) => invite.food[i] === person)
    .map(item => item.name + " — " + quantityForInvite(item.quantity, recipe.servings)).join(", ");
  return [`Готовим вместе · ${recipe.title}`, `Встречаемся ${inviteWhen(invite.time)}. ${invitePortionNote(recipe)}`,
    food("host") ? "У меня есть: " + food("host") + "." : "Все продукты приносишь ты.",
    food("guest") ? "Захвати с собой: " + food("guest") + "." : "Продукты уже у меня, приходи к столу.",
    "Моя задача: " + invite.host, "Твоя задача: " + invite.guest];
}

function dinnerInviteUrl(invite) {
  const card = document.createElement("article");
  inviteLines(invite).forEach((line, index) => {
    const node = document.createElement(index === 0 ? "h1" : "p");
    node.textContent = line;
    card.append(node);
  });
  const html = `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ужин с соседом · Level Up</title><style>body{margin:0;padding:5vw;background:#1f382b;color:#fff4d8;font:1rem/1.5 system-ui}article{max-width:34rem;margin:auto;padding:1.5rem;background:#304b39;border-radius:1rem;overflow-wrap:anywhere}h1{font:2rem Georgia;color:#ede9b3}</style>${card.outerHTML}</html>`;
  return snapshotHtmlUrl(html, "Level_Up_Dinner");
}

function renderDinnerInvites(progress) {
  const invites = (progress.invites ?? []).filter(validDinnerInvite).sort((a, b) => b.time.localeCompare(a.time));
  inviteField("room").hidden = !invites.length;
  if (!invites.length) return;
  inviteField("count").textContent = `Создано приглашений — ${invites.length}. Готовили вместе — ${invites.filter(item => item.outcome === "together").length}.`;
  inviteField("list").replaceChildren(...invites.map(item => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "back";
    const recipe = dinnerRecipes.find(recipe => recipe.id === item.recipeId);
    button.textContent = `${recipe.title} · ${inviteWhen(item.time)}`;
    button.addEventListener("click", () => openDinnerInvite(item));
    li.append(button);
    if (item.outcome) li.append(item.outcome === "together" ? " Готовили вместе" : " Не состоялся");
    return li;
  }));
}

function fillInviteForm() {
  const recipe = dinnerRecipes.find(item => item.id === inviteDraft.recipeId);
  inviteField("servings").textContent = invitePortionNote(recipe);
  inviteField("time").value = inviteDraft.time;
  inviteField("host-role").value = inviteDraft.host;
  inviteField("guest-role").value = inviteDraft.guest;
  inviteField("food").replaceChildren(...recipe.ingredients.map((item, index) => {
    const label = document.createElement("label");
    label.append(`${item.name} · ${quantityForInvite(item.quantity, recipe.servings)}`);
    const owner = document.createElement("select");
    owner.add(new Option("У меня", "host"));
    owner.add(new Option("Принесёт сосед", "guest"));
    owner.value = inviteDraft.food[index];
    label.append(owner);
    return label;
  }));
  inviteField("form").hidden = false;
  inviteField("result").hidden = true;
  inviteField("status").textContent = "";
}

function showInviteResult() {
  inviteField("form").hidden = true;
  inviteField("result").hidden = false;
  inviteField("text").textContent = inviteLines(inviteDraft).join("\n\n");
  inviteField("manual").hidden = true;
  inviteField("outcomes").hidden = new Date(inviteDraft.time) > new Date() && !inviteDraft.outcome;
  for (const button of inviteField("outcomes").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.value === inviteDraft.outcome));
  }
}

function recipeInviteRoles(recipe, tools) {
  const steps = recipe.steps.map(step => describeCookingStep(step, tools));
  const cooking = steps.find(step => ["fry", "simmer", "bake", "microwave", "multicook", "toast"].includes(step.animation));
  const hostStep = cooking ?? steps[steps.length - 1];
  const guestStep = steps.find(step => step !== hostStep);
  const shortInstruction = (step, fallback) => {
    const firstSentence = step?.instruction.split(/(?<=[.!?])\s+/)[0];
    return firstSentence && firstSentence.length <= 140 ? firstSentence : fallback;
  };
  return {
    host: shortInstruction(hostStep, "Готовлю блюдо по шагам и слежу за временем."),
    guest: shortInstruction(guestStep, "Подготавливаю продукты и накрываю на стол."),
  };
}

function openDinnerInvite(existing) {
  const recipe = existing ? dinnerRecipes.find(item => item.id === existing.recipeId) : visibleAttempt?.recipe;
  if (!recipe) return;
  const when = new Date();
  when.setHours(when.getHours() + 1, 0, 0, 0);
  inviteDraft = existing ? {...existing, food: [...existing.food]} : {
    id: newActivityId(), recipeId: recipe.id, attempt: visibleAttempt.id,
    time: localPlanDate(when) + "T" + String(when.getHours()).padStart(2, "0") + ":00",
    food: recipe.ingredients.map((_, i) => i === 1 ? "guest" : "host"),
    ...recipeInviteRoles(recipe, visibleAttempt.tools), outcome: "",
  };
  inviteField("dish").textContent = recipe.title;
  inviteField("status").textContent = "";
  if (existing) showInviteResult(); else fillInviteForm();
  inviteDialog.showModal();
}

inviteField("open").addEventListener("click", () => {
  const existing = (dinnerProgress().invites ?? []).find(item => item.attempt === visibleAttempt?.id && !item.outcome);
  openDinnerInvite(existing);
});
inviteField("edit").addEventListener("click", fillInviteForm);
inviteField("form").addEventListener("submit", async event => {
  event.preventDefault();
  const update = {...inviteDraft, time: inviteField("time").value, host: inviteField("host-role").value.trim(),
    guest: inviteField("guest-role").value.trim(), food: [...inviteField("food").querySelectorAll("select")].map(el => el.value)};
  if (!validDinnerInvite(update)) {
    inviteField("status").textContent = "Проверь время встречи и задачи обоих участников.";
    return;
  }
  const submit = event.currentTarget.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    inviteDraft = await updateProgress(progress => {
      progress.invites ??= [];
      const current = progress.invites.find(item => item.id === update.id);
      if (current) Object.assign(current, {...update, outcome: current.outcome});
      else progress.invites.push(update);
      return { changed: true, value: current ?? update };
    });
    showInviteResult();
    renderDinnerInvites(dinnerProgress());
  } catch {
    inviteField("status").textContent = "Не удалось сохранить приглашение.";
  } finally { submit.disabled = false; }
});

async function copyDinnerInvite(link) {
  const value = link ? dinnerInviteUrl(inviteDraft) : inviteLines(inviteDraft).join("\n\n");
  try {
    await navigator.clipboard.writeText(value);
    inviteField("status").textContent = link ? "Ссылка скопирована." : "Текст приглашения скопирован.";
  } catch {
    const manual = inviteField("manual");
    manual.hidden = false;
    manual.value = value;
    manual.focus();
    manual.select();
    inviteField("status").textContent = "Скопируй выделенное и отправь соседу.";
  }
}

inviteField("link").addEventListener("click", () => copyDinnerInvite(true));
inviteField("copy").addEventListener("click", () => copyDinnerInvite(false));
inviteField("outcomes").addEventListener("click", async event => {
  const button = event.target.closest("button");
  if (!button) return;
  const id = inviteDraft.id;
  try {
    const saved = await updateProgress(progress => {
      const item = progress.invites?.find(invite => invite.id === id);
      if (!item) throw new Error("Missing invite");
      item.outcome = button.value;
      return { changed: true, value: item };
    });
    if (inviteDraft.id === id) {
      inviteDraft = saved;
      showInviteResult();
      inviteField("status").textContent = "Итог сохранён.";
    }
    renderDinnerInvites(dinnerProgress());
  } catch { inviteField("status").textContent = "Не удалось сохранить итог."; }
});
