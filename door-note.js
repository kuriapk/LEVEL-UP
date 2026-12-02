"use strict";

function localPlanDate(date = new Date()) {
  const pad = number => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function validPlanDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    localPlanDate(new Date(value + "T12:00")) === value;
}

function dateForPlayer(value) {
  return new Date(value + "T12:00").toLocaleDateString("ru-RU", {weekday: "short", day: "numeric", month: "long"});
}

function validDoorNote(note) {
  return note && /^[0-9a-f-]{36}$/.test(note.id) && validPlanDate(note.date) &&
    typeof note.cue === "string" && note.cue.length > 0 && note.cue.length <= 100 &&
    typeof note.step === "string" && note.step.length > 0 && note.step.length <= 110 &&
    typeof note.prep === "string" && note.prep.length <= 110 && typeof note.prepared === "boolean" &&
    ["", "yes", "no"].includes(note.response) &&
    (note.kind === "workout" ? ["home", "outdoor"].includes(note.place) && workoutPlans.some(plan => plan.id === note.target) :
      note.kind === "meal" && dinnerRecipes.some(recipe => recipe.id === note.target));
}

const doorDialog = document.querySelector("#door-dialog");
const doorField = id => document.getElementById("door-" + id);
let editingDoorNote = null;

function doorOptions(kind) {
  return kind === "meal" ? dinnerRecipes : workoutPlans;
}

function renderDoorNote(progress) {
  const note = progress.doorNote;
  const present = validDoorNote(note);
  doorField("pinned").hidden = !present;
  if (!present) return;
  const plan = doorOptions(note.kind).find(item => item.id === note.target);
  doorField("pinned-title").textContent = `Записка · ${dateForPlayer(note.date)}`;
  doorField("preview").textContent = `Когда я ${note.cue}, ${note.step}. ${note.prep ? (note.prepared ? "Уже подготовлено: " : "Подготовить: ") + note.prep + "." : ""}`;
  doorField("launch").textContent = `Открыть · ${plan.title}`;
  doorField("read").textContent = note.date <= localPlanDate() && !note.response ? "Ответить питомцу" : "К записке";
}

function fillDoorTargets(target) {
  const kind = doorField("kind").value;
  const select = doorField("target");
  select.replaceChildren(...doorOptions(kind).map(item => {
    const gear = kind === "workout" ? ` · ${workoutGear[item.gear]}` : "";
    return new Option(`${item.title} · ${item.minutes} мин${gear}`, item.id);
  }));
  if (target) select.value = target;
  doorField("place-label").hidden = kind !== "workout";
}

function openDoorNote() {
  const saved = dinnerProgress().doorNote;
  const note = validDoorNote(saved) ? saved : null;
  editingDoorNote = note;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  doorField("date").value = note?.date ?? localPlanDate(tomorrow);
  doorField("cue").value = note?.cue ?? "";
  doorField("step").value = note?.step ?? "";
  doorField("prep").value = note?.prep ?? "";
  doorField("prepared").checked = note?.prepared ?? false;
  doorField("prepared").disabled = !doorField("prep").value.trim();
  doorField("kind").value = note?.kind ?? "workout";
  fillDoorTargets(note?.target);
  doorField("place").value = note?.place ?? "home";
  doorField("response").value = note?.response ?? "";
  const pet = companionFor(selected);
  doorField("question").textContent = `${pet?.name ?? "Питомец"} спрашивает: «Когда это случилось, вспомнил о плане?»`;
  doorField("reflection").hidden = !note || note.date > localPlanDate();
  doorField("remove").hidden = !note;
  doorField("form").querySelector('[type="submit"]').textContent = note ? "Сохранить записку" : "Повесить записку";
  doorField("status").textContent = "";
  doorDialog.showModal();
}

doorField("open").addEventListener("click", openDoorNote);
doorField("read").addEventListener("click", openDoorNote);
doorField("kind").addEventListener("change", () => fillDoorTargets());
doorField("form").addEventListener("input", event => {
  if (event.target === doorField("prep")) {
    doorField("prepared").disabled = !doorField("prep").value.trim();
    doorField("prepared").checked = false;
  }
  const old = editingDoorNote;
  const sameCue = old && old.date === doorField("date").value && old.kind === doorField("kind").value &&
    old.target === doorField("target").value && old.cue === doorField("cue").value.trim() &&
    old.step === doorField("step").value.trim() && (old.kind === "meal" || old.place === doorField("place").value);
  doorField("reflection").hidden = !sameCue || old.date > localPlanDate();
  if (!sameCue) doorField("response").value = "";
});
doorField("form").addEventListener("submit", async event => {
  event.preventDefault();
  const date = doorField("date").value;
  const kind = doorField("kind").value;
  const target = doorField("target").value;
  const place = doorField("place").value;
  const note = {
    id: newActivityId(), date, kind, target, place,
    cue: doorField("cue").value.trim(), step: doorField("step").value.trim(),
    prep: doorField("prep").value.trim(), prepared: doorField("prepared").checked,
    response: doorField("reflection").hidden ? "" : doorField("response").value,
  };
  if (!validDoorNote(note)) {
    doorField("status").textContent = "Укажи событие и первый шаг.";
    return;
  }
  try {
    await updateProgress(progress => {
      const old = progress.doorNote;
      if (old && old.date === date && old.kind === kind && old.target === target && (kind === "meal" || old.place === place)) note.id = old.id;
      progress.doorNote = note;
      return { changed: true };
    });
    renderDoorNote(dinnerProgress());
    doorDialog.close();
  } catch {
    doorField("status").textContent = "Не удалось сохранить записку в браузере.";
  }
});

doorField("remove").addEventListener("click", async () => {
  try {
    await updateProgress(progress => {
      delete progress.doorNote;
      return { changed: true };
    });
    renderDoorNote(dinnerProgress());
    doorDialog.close();
  } catch {
    doorField("status").textContent = "Не удалось снять записку.";
  }
});

doorField("launch").addEventListener("click", async () => {
  const note = dinnerProgress().doorNote;
  if (!validDoorNote(note)) return renderDoorNote(dinnerProgress());
  const plan = doorOptions(note.kind).find(item => item.id === note.target);
  try {
    const href = note.kind === "meal" ? await catalogDinnerHref(plan, "door-" + note.id) :
      workoutSessionHref({ plan, place: note.place, id: "workout-" + note.id });
    if (location.hash === "#character") location.hash = href;
  } catch {
    doorField("preview").textContent = "Не удалось открыть план. Попробуй ещё раз.";
  }
});

for (const button of document.querySelectorAll("[data-plan-close]")) {
  button.addEventListener("click", () => button.closest("dialog").close());
}

window.addEventListener("hashchange", () => {
  for (const dialog of document.querySelectorAll(".plan-dialog[open]")) dialog.close();
});
window.addEventListener("storage", event => {
  if ((!event.key || event.key === dinnerProgressKey) && location.hash === "#character") {
    const progress = dinnerProgress();
    renderDoorNote(progress);
    renderDinnerInvites(progress);
  }
});
window.addEventListener("levelup:daychange", () => {
  if (location.hash === "#character") renderDoorNote(dinnerProgress());
});
