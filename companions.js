"use strict";

const companions = {
  sweater: {
    name: "Рыжик", animal: "лисёнок", art: "fox", voiceRate: 1.07,
    today: "Сначала глянем, сколько времени есть.",
    recipe: "Проверь, что уже есть дома. Может, обойдёмся без магазина.",
    workout: "Освободи место и положи нужный инвентарь рядом.",
    finish: "Если блюдо удалось, отложи минутку записать, что ты изменил в рецепте.",
  },
  glasses: {
    name: "Соня", animal: "совёнок", art: "owl", voiceRate: 1.03,
    today: "Давай выберем один посильный шаг.",
    recipe: "Прочитай рецепт целиком. Так проще заметить долгий шаг.",
    workout: "Проверь, где в плане разминка и паузы.",
    finish: "Вспомни, на каком шаге пришлось задержаться. Его удобно перечитать перед повтором.",
  },
  headphones: {
    name: "Бит", animal: "енот", art: "raccoon", voiceRate: 1.11,
    today: "Можно начать с короткого плана и войти в ритм.",
    recipe: "Достань посуду и продукты, потом включай любимый трек.",
    workout: "Глянь, в каком порядке идут упражнения. В паузе будет проще найти следующее.",
    finish: "Если в прошлый раз один шаг сбил ритм, разбери его до того, как включишь плиту.",
  },
  hoodie: {
    name: "Плюш", animal: "красная панда", art: "red-panda", voiceRate: 0.94,
    today: "Если день был длинным, выбери самое простое задание.",
    recipe: "Для знакомого блюда проверь продукты перед началом.",
    workout: "Выбери длительность, на которую сегодня хватает времени.",
    finish: "Этот рецепт уже знакомый. Оставь его на вечер, когда захочется меньше думать о выборе.",
  },
  backpack: {
    name: "Топа", animal: "ёж", art: "hedgehog", voiceRate: 0.99,
    today: "Сверь время и то, что есть под рукой.",
    recipe: "Поставь рядом миску для нарезанного, чтобы освободить доску.",
    workout: "Отметь доступный инвентарь, чтобы план подошёл твоему месту.",
    finish: "Запомни, сколько посуды понадобилось. В следующий раз можно достать её заранее.",
  },
  braid: {
    name: "Вафля", animal: "кролик", art: "rabbit", voiceRate: 1.15,
    today: "Начни с того задания, которое проще вписать в день.",
    recipe: "Проверь, на сколько порций рассчитан рецепт.",
    workout: "Посмотри заранее, нужна ли опора для следующего упражнения.",
    finish: "Если сохранил блюдо, оно будет ждать тебя в «Проверенных».",
  },
};

function companionFor(hero) {
  const pet = companions[hero?.portrait];
  if (!pet) return null;
  return hero.petName ? { ...pet, name: hero.petName } : pet;
}

function companionImage(pet) {
  const image = document.createElement("img");
  image.src = `assets/pets/${pet.art}.webp`;
  image.alt = "";
  image.width = 64;
  image.height = 64;
  image.className = "companion-avatar";
  return image;
}

const companionPanel = document.querySelector("#daily-companion");
const companionTip = document.querySelector("#daily-tip");
const companionNext = document.querySelector("#companion-next");
const roomPet = document.querySelector("#room-pet");
const roomListen = document.querySelector("#companion-listen");
const roomVoiceStatus = document.querySelector("#companion-voice-status");
const companionAuto = document.querySelector("#companion-auto");
const companionAutoKey = "level-up-next.pet-voice-auto.v1";
let companionVoice = { key: "", lines: [], index: 0 };
let speakingTip = null;
let lastSpokenTip = "";

try {
  companionAuto.checked = localStorage.getItem(companionAutoKey) === "true";
} catch {
  // The control still works for this visit.
}

function stopCompanionSpeech() {
  if (!speakingTip) return;
  const { audio, button } = speakingTip;
  speakingTip = null;
  audio.pause();
  button.textContent = "Послушать";
}

function playCompanionSpeech(clip, pet, button, status, automatic = false) {
  const key = `${location.hash}/${pet?.art}/${clip}`;
  if (automatic && (!companionAuto.checked || lastSpokenTip === key || document.hidden || button.closest("[hidden]"))) return;
  lastSpokenTip = key;
  if (speakingTip?.button === button && speakingTip.clip === clip) {
    if (!automatic) stopCompanionSpeech();
    return;
  }
  stopCompanionSpeech();
  status.hidden = true;
  const audio = new Audio(`assets/pet-voices/${clip}.mp3`);
  audio.preservesPitch = false;
  audio.playbackRate = pet?.voiceRate ?? 1;
  speakingTip = { audio, button, clip };
  button.textContent = "Остановить";
  audio.addEventListener("ended", () => {
    if (speakingTip?.audio === audio) stopCompanionSpeech();
  });
  audio.play().catch(error => {
    if (speakingTip?.audio !== audio) return;
    stopCompanionSpeech();
    if (automatic && error.name === "NotAllowedError") return;
    status.textContent = "Не удалось воспроизвести совет. Попробуй ещё раз.";
    status.hidden = false;
  });
}

window.addEventListener("hashchange", stopCompanionSpeech);
window.addEventListener("pagehide", stopCompanionSpeech);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopCompanionSpeech();
});

function renderDailyCompanion(hero, mission, tip) {
  const pet = companionFor(hero);
  roomPet.hidden = !pet;
  if (!pet) {
    companionPanel.hidden = true;
    return;
  }
  const key = `${hero.portrait}-${pet.name}-${mission.day}-${mission.kind}-${mission.complete}`;
  if (companionVoice.key !== key) {
    if (speakingTip?.button === roomListen) stopCompanionSpeech();
    roomVoiceStatus.hidden = true;
    const activity = mission.kind === "workout" ? "workout" : "recipe";
    companionVoice = { key, pet, index: 0, lines: [
      { text: tip, clip: `daily-${mission.index + 1}${mission.fallback ? "-alt" : ""}` },
      { text: pet.today, clip: `pet-${pet.art}-today` },
      { text: pet[activity], clip: `pet-${pet.art}-${activity}` },
    ] };
  }
  const name = document.querySelector("#companion-name");
  name.textContent = pet.name;
  name.title = pet.animal;
  roomPet.setAttribute("aria-label", `Спросить совет у питомца · ${pet.name}`);
  roomPet.title = `${pet.name} · Ещё совет`;
  const art = document.querySelector("#companion-art");
  if (art.dataset.pet !== pet.art) {
    art.dataset.pet = pet.art;
    art.replaceChildren(companionImage(pet));
  }
  companionPanel.hidden = false;
  companionTip.textContent = companionVoice.lines[companionVoice.index].text;
  playRoomTip(true);
}

function playRoomTip(automatic = false) {
  const line = companionVoice.lines[companionVoice.index];
  if (line) playCompanionSpeech(line.clip, companionVoice.pet, roomListen, roomVoiceStatus, automatic);
}

roomListen.addEventListener("click", () => playRoomTip());
companionAuto.addEventListener("change", () => {
  try {
    localStorage.setItem(companionAutoKey, String(companionAuto.checked));
  } catch {
    // Keep using the selected setting in memory.
  }
  if (companionAuto.checked) {
    lastSpokenTip = "";
    playRoomTip(true);
  } else {
    stopCompanionSpeech();
  }
});
companionNext.addEventListener("click", () => {
  if (!companionVoice.lines.length) return;
  companionVoice.index = (companionVoice.index + 1) % companionVoice.lines.length;
  companionTip.textContent = companionVoice.lines[companionVoice.index].text;
  playRoomTip();
});

roomPet.addEventListener("click", () => companionNext.click());
