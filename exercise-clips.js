"use strict";

// Each list follows the order of the numbered MP4 files for that character.
const exerciseClipTopicsByHero = {
  sweater: [
    "band-seated-row", "none-glute-bridge", "bench-incline-push-up", "dumbbells-bent-over-row",
    "band-side-step", "dumbbells-biceps-curl", "parallel-supported-hold", "none-squat",
    "none-wall-push-up", "low-rail", "bench-sit-to-stand", "none-calf-raise",
    "parallel-supported-dip", "low-rail", "low-rail", "bench-seated-knee-raise",
  ],
  glasses: [
    "parallel-supported-hold", "high-rail", "parallel-supported-dip", "none-calf-raise",
    "dumbbells-bent-over-row", "bench-incline-push-up", "bench-sit-to-stand", "high-rail",
    "bar-supported-hang", "band-seated-row", "bench-seated-knee-raise", "dumbbells-biceps-curl",
    "band-side-step", "none-glute-bridge", "none-wall-push-up", "none-squat",
  ],
  backpack: [
    "high-rail", "low-rail", "dumbbells-bent-over-row", "parallel-supported-dip",
    "none-calf-raise", "high-rail", "bar-supported-hang", "bench-seated-knee-raise",
    "bench-incline-push-up", "bench-sit-to-stand", "dumbbells-biceps-curl", "band-side-step",
    "band-seated-row", "none-glute-bridge", "none-wall-push-up", "none-squat",
  ],
  headphones: [
    "band-seated-row", "none-wall-push-up", "none-squat", "none-glute-bridge",
    "band-side-step", "high-rail", "bench-incline-push-up", "parallel-supported-dip",
    "parallel-supported-hold", "none-calf-raise", "high-rail", "high-rail",
    "bench-seated-knee-raise", "bench-sit-to-stand", "dumbbells-biceps-curl", "dumbbells-bent-over-row",
  ],
  hoodie: [
    "bar-supported-hang", "parallel-supported-dip", "bench-sit-to-stand", "band-side-step",
    "parallel-supported-hold", "band-seated-row", "none-calf-raise", "high-rail",
    "dumbbells-biceps-curl", "dumbbells-bent-over-row", "none-glute-bridge", "none-wall-push-up",
    "none-squat",
  ],
};

const exerciseClipHeroes = {
  sweater: "Герой с тёмными кудрями",
  glasses: "Героиня в очках",
  backpack: "Герой в бирюзовой форме",
  headphones: "Рыжеволосый герой",
  hoodie: "Героиня в жёлтом худи",
};

function exerciseClipHeroLabel(portrait) {
  const { name } = characterProfile(portrait);
  const description = exerciseClipHeroes[portrait];
  return name ? `${name} · ${description}` : description;
}

const exerciseClipTitles = new Map([...workoutExercises].map(([id, exercise]) => [id, exercise.title]));
exerciseClipTitles.set("low-rail", "Сцены у низкой перекладины");
exerciseClipTitles.set("high-rail", "Сцены у высокой перекладины");

const exerciseClips = new Map();
for (const [hero, topics] of Object.entries(exerciseClipTopicsByHero)) {
  topics.forEach((topic, index) => {
    if (!exerciseClips.has(topic)) exerciseClips.set(topic, []);
    const number = String(index + 1).padStart(2, "0");
    exerciseClips.get(topic).push({ hero, src: `assets/exercise-clips/${hero}-${number}.mp4` });
  });
}

const exerciseClipLibrary = document.querySelector("#exercise-clip-library");
const clipTopicSelect = document.querySelector("#exercise-clip-topic");
const clipVariantSelect = document.querySelector("#exercise-clip-variant");
const exerciseLibraryVideo = document.querySelector("#exercise-library-video");
const exerciseStepClip = document.querySelector("#exercise-step-clip");
const exerciseStepVideo = exerciseStepClip.querySelector("video");
const exerciseMotionPreference = matchMedia("(prefers-reduced-motion: reduce)");

function setExerciseVideo(video, src, label) {
  if (video.getAttribute("src") === src) return;
  video.pause();
  video.setAttribute("aria-label", label);
  video.src = src;
  if (!exerciseMotionPreference.matches && !document.hidden) video.play().catch(() => {});
}

function releaseExerciseVideo(video) {
  if (!video.hasAttribute("src")) return;
  video.pause();
  video.removeAttribute("src");
  video.load();
}

function showExerciseClip(exercise, portrait) {
  const variants = exerciseClips.get(exercise.id);
  exerciseStepClip.hidden = !variants;
  if (!variants) {
    releaseExerciseVideo(exerciseStepVideo);
    return;
  }
  const clip = variants.find(item => item.hero === portrait) ?? variants[0];
  exerciseStepClip.querySelector("figcaption").textContent = exerciseClipHeroLabel(clip.hero);
  setExerciseVideo(exerciseStepVideo, clip.src, exercise.title);
}

for (const [topic, title] of exerciseClipTitles) {
  if (exerciseClips.has(topic)) clipTopicSelect.add(new Option(title, topic));
}

function showGalleryVariant() {
  setExerciseVideo(exerciseLibraryVideo, clipVariantSelect.value, exerciseClipTitles.get(clipTopicSelect.value));
}

function showGalleryTopic() {
  const variants = exerciseClips.get(clipTopicSelect.value);
  const seen = new Map();
  clipVariantSelect.replaceChildren(...variants.map(clip => {
    const occurrence = (seen.get(clip.hero) || 0) + 1;
    seen.set(clip.hero, occurrence);
    const repeated = variants.some(other => other.hero === clip.hero && other !== clip);
    const label = exerciseClipHeroLabel(clip.hero) + (repeated ? ` · ${occurrence}` : "");
    return new Option(label, clip.src);
  }));
  const preferred = variants.find(clip => clip.hero === selected.portrait);
  if (preferred) clipVariantSelect.value = preferred.src;
  showGalleryVariant();
}

exerciseClipLibrary.addEventListener("toggle", () => {
  if (exerciseClipLibrary.open) showGalleryTopic();
  else releaseExerciseVideo(exerciseLibraryVideo);
});
clipTopicSelect.addEventListener("change", showGalleryTopic);
clipVariantSelect.addEventListener("change", showGalleryVariant);

function leaveExerciseClips(route) {
  if (route !== "workout") releaseExerciseVideo(exerciseStepVideo);
  if (route !== "workouts" && exerciseClipLibrary.open) {
    exerciseClipLibrary.open = false;
    releaseExerciseVideo(exerciseLibraryVideo);
  }
}

function pauseExerciseVideos() {
  exerciseStepVideo.pause();
  exerciseLibraryVideo.pause();
}
document.addEventListener("visibilitychange", () => { if (document.hidden) pauseExerciseVideos(); });
exerciseMotionPreference.addEventListener("change", event => { if (event.matches) pauseExerciseVideos(); });
