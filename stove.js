"use strict";

// For each single-burner recipe, mark the contiguous steps that occupy the
// burner, including any simmering or waiting with the pan still on the heat.
// Durations come from those steps in the recipe catalog, in their original order.
const stoveGuides = [
  {
    id: "rf-139903", firstHot: 0, lastHot: 0,
    phases: ["Поставь рядом жаропрочную миску.", "Вскипяти воду в кастрюле и залей кускус в миске.",
      "Дай кускусу набухнуть под крышкой. Нарежь овощи и заправь салат."],
  },
  {
    id: "rf-64770", firstHot: 1, lastHot: 2,
    phases: ["Нарежь помидор и зелень.", "Прогрей помидоры на сковороде, добавь яйца и дождись готовности.",
      "Сними сковороду с плиты, посоли яичницу и добавь зелень."],
  },
  {
    id: "rf-9733", firstHot: 2, lastHot: 2,
    phases: ["Натри сыр, нарежь укроп и взбей смесь для омлета.", "Растопи масло и готовь омлет под крышкой до готовности.",
      "Переставь сковороду на подставку и дай омлету немного постоять."],
  },
  {
    id: "rf-171234", firstHot: 2, lastHot: 2,
    phases: ["Замеси творожное тесто с бананом и сформируй сырники.", "Обжарь сырники небольшими партиями до готовности.",
      "Переложи сырники на бумажное полотенце и подай на стол."],
  },
  {
    id: "rf-120477", firstHot: 1, lastHot: 2,
    phases: ["Нарежь овощи, промой рис и подготовь горошек.", "Обжарь овощи, добавь рис и воду. Конфорка занята, пока рис томится под крышкой.",
      "Сними кастрюлю с огня и разрыхли рис вилкой."],
  },
];

const stoveForm = document.querySelector("#stove-form");
const stoveStatus = document.querySelector("#stove-status");
const stoveResults = document.querySelector("#stove-results");
const stoveError = document.querySelector("#stove-error");
const stoveWindowKey = "level-up-next.stove-window.v1";

function stoveClock(minutes) {
  const dayMinute = minutes % 1440;
  return String(Math.floor(dayMinute / 60)).padStart(2, "0") + ":" + String(dayMinute % 60).padStart(2, "0");
}

function stoveStamp(minutes) {
  return stoveClock(minutes) + (minutes >= 1440 ? " (+1 день)" : "");
}

function stoveTimeValue(input) {
  const [hours, minutes] = input.value.split(":").map(Number);
  return hours * 60 + minutes;
}

function stoveSchedule(guide, start, wait) {
  const recipe = dinnerRecipes.find(item => item.id === guide.id);
  const duration = steps => steps.reduce((sum, step) => sum + step[1], 0);
  const prep = duration(recipe.steps.slice(0, guide.firstHot));
  const hot = duration(recipe.steps.slice(guide.firstHot, guide.lastHot + 1));
  const after = duration(recipe.steps.slice(guide.lastHot + 1));
  const on = start + Math.max(prep, wait);
  const off = on + hot;
  return { guide, recipe, prep, hot, after, on, off, finish: off + after };
}

function stoveCard(plan, start) {
  const { guide, recipe, prep, hot, after, on, off, finish } = plan;
  const item = document.createElement("article");
  item.className = "dinner-card stove-card";
  const title = document.createElement("h2");
  title.textContent = recipe.title;
  const facts = document.createElement("p");
  facts.className = "stove-times";
  facts.textContent = `Плита свободна ≈ ${stoveStamp(off)} · Еда готова ≈ ${stoveStamp(finish)}`;
  const heading = document.createElement("header");
  heading.className = "stove-heading";
  const caption = document.createElement("div");
  caption.append(title, facts);
  heading.append(dishImage(recipe), caption);
  const phases = document.createElement("ol");
  const labels = [
    prep ? `До плиты · ${prep} мин` : "Перед началом",
    `На плите · ${hot} мин · ${stoveStamp(on)}–${stoveStamp(off)}`,
    `После плиты · ${after} мин`,
  ];
  guide.phases.forEach((text, index) => {
    const row = document.createElement("li");
    const label = document.createElement("strong");
    label.textContent = labels[index];
    row.append(label, text);
    phases.append(row);
  });
  const open = document.createElement("button");
  open.className = "back";
  open.type = "button";
  open.dataset.stoveRecipe = recipe.id;
  open.textContent = "Открыть рецепт";
  open.setAttribute("aria-label", `Открыть рецепт «${recipe.title}»`);
  const total = document.createElement("small");
  total.textContent = `Примерно ${finish - start} мин с учётом очереди`;
  item.append(heading, phases, total, open);
  return item;
}

function renderStovePlanner() {
  const fields = stoveForm.elements;
  if (!stoveForm.dataset.initialized) {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    fields.start.value = stoveClock(minutes);
    fields.deadline.value = stoveClock(minutes + 15);
    fields.nextDay.checked = minutes + 15 >= 1440;
    try {
      const saved = JSON.parse(sessionStorage.getItem(stoveWindowKey));
      if (saved?.day === now.toDateString()) {
        for (const name of ["start", "deadline", "wait", "total"]) fields[name].value = saved[name];
        fields.nextDay.checked = saved.nextDay === true;
      }
    } catch { /* The form still works without browser storage. */ }
    stoveForm.dataset.initialized = "true";
  }
  stoveResults.replaceChildren();
  stoveError.hidden = true;
  if (!stoveForm.checkValidity()) {
    stoveStatus.textContent = "Заполни время начала, срок освобождения плиты и длительность.";
    return;
  }
  const start = stoveTimeValue(fields.start);
  const deadline = stoveTimeValue(fields.deadline) + (fields.nextDay.checked ? 1440 : 0);
  const wait = fields.wait.valueAsNumber;
  if (deadline <= start + wait) {
    stoveStatus.textContent = "Конфорку нужно освободить после начала твоей очереди. Если это после полуночи, отметь следующие сутки.";
    return;
  }
  const plans = stoveGuides.map(guide => stoveSchedule(guide, start, wait))
    .filter(plan => plan.off <= deadline && plan.finish <= start + fields.total.valueAsNumber)
    .sort((a, b) => a.finish - b.finish || a.off - b.off);
  if (!plans.length) {
    stoveStatus.textContent = "Среди пяти блюд нет подходящего. Проверь время до еды и сколько минут свободна конфорка.";
    return;
  }
  stoveStatus.textContent = `Подходит блюд: ${plans.length}. Время ориентировочное, включая нагрев и томление.`;
  stoveResults.append(...plans.map(plan => stoveCard(plan, start)));
}

stoveForm.addEventListener("input", () => {
  renderStovePlanner();
  if (!stoveForm.checkValidity()) return;
  const fields = stoveForm.elements;
  try {
    sessionStorage.setItem(stoveWindowKey, JSON.stringify({
      day: new Date().toDateString(),
      start: fields.start.value, deadline: fields.deadline.value,
      wait: fields.wait.value, total: fields.total.value, nextDay: fields.nextDay.checked,
    }));
  } catch { /* The current tab retains the form values in memory. */ }
});
stoveForm.addEventListener("submit", event => {
  event.preventDefault();
  renderStovePlanner();
});

stoveResults.addEventListener("click", async event => {
  const button = event.target.closest("button[data-stove-recipe]");
  if (!button || button.disabled) return;
  const recipe = dinnerRecipes.find(item => item.id === button.dataset.stoveRecipe);
  button.disabled = true;
  try {
    const href = await catalogDinnerHref(recipe, `stove-${newActivityId()}`, ["stove"]);
    if (location.hash === "#stove") location.hash = href;
  } catch {
    stoveError.textContent = "Не удалось открыть рецепт. Попробуй ещё раз.";
    stoveError.hidden = false;
  } finally {
    button.disabled = false;
  }
});
