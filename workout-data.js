"use strict";

// Generated from catalogs.js and exercises.js by tools/export-workouts.js.
const workoutPlaces = {
  "home": "Домашний спортзал",
  "outdoor": "Уличная площадка"
};

const workoutGear = {
  "none": "Без инвентаря",
  "band": "Резинка",
  "dumbbells": "Гантели",
  "bench": "Скамья",
  "bar": "Турник",
  "parallel": "Брусья"
};

const workoutLevels = {
  "start": "Начальный",
  "steady": "Средний",
  "practiced": "Продвинутый"
};

const workoutExercises = new Map([
  ["none-squat",{"id":"none-squat","gear":"none","title":"Приседание до удобной глубины","level":"start","primaryMuscles":["quads","glutes"],"secondaryMuscles":["core"],"cue":"Отведи таз назад и направляй колени по линии носков.","requirements":null,"source":"https://makefitness.pro/upragnenia-bez-gantelei-v-domashnih-usloviah/"}],
  ["none-wall-push-up",{"id":"none-wall-push-up","gear":"none","title":"Отжимание от стены или устойчивой опоры","level":"start","primaryMuscles":["chest","triceps"],"secondaryMuscles":["shoulders","core"],"cue":"Поставь ладони на стену и приблизь к ней грудь, сохраняя корпус прямым.","requirements":"Стена или устойчивая высокая опора","source":"https://makefitness.pro/upragnenia-bez-gantelei-v-domashnih-usloviah/"}],
  ["none-glute-bridge",{"id":"none-glute-bridge","gear":"none","title":"Ягодичный мост лёжа","level":"start","primaryMuscles":["glutes"],"secondaryMuscles":["hamstrings","core"],"cue":"Упрись стопами в пол и подними таз до линии бёдер и корпуса.","requirements":null,"source":null}],
  ["band-seated-row",{"id":"band-seated-row","gear":"band","title":"Тяга резинки к поясу сидя","level":"start","primaryMuscles":["back"],"secondaryMuscles":["biceps","shoulders"],"cue":"Зафиксируй ленту перед собой и веди локти вдоль корпуса.","requirements":"Длинная лента и крепление перед собой","source":null}],
  ["band-side-step",{"id":"band-side-step","gear":"band","title":"Шаги в сторону с резинкой над коленями","level":"start","primaryMuscles":["glutes"],"secondaryMuscles":["quads","core"],"cue":"Слегка согни колени и делай небольшие шаги в обе стороны.","requirements":"Мини-петля","source":"https://makefitness.pro/upragnenia-s-fitnes-rezinkoi/"}],
  ["band-pull-apart",{"id":"band-pull-apart","gear":"band","title":"Разведение рук с лёгкой резинкой","level":"start","primaryMuscles":["shoulders","back"],"secondaryMuscles":[],"cue":"Держи руки перед грудью и разводи их в стороны с мягкими локтями.","requirements":"Длинная лента","source":"https://makefitness.pro/upragnenia-s-fitnes-rezinkoi/"}],
  ["dumbbells-goblet-squat",{"id":"dumbbells-goblet-squat","gear":"dumbbells","title":"Приседание с лёгкой гантелью","level":"start","primaryMuscles":["quads","glutes"],"secondaryMuscles":["core"],"cue":"Держи гантель у груди и приседай с опорой на всю стопу.","requirements":null,"source":null}],
  ["dumbbells-bent-over-row",{"id":"dumbbells-bent-over-row","gear":"dumbbells","title":"Тяга лёгких гантелей к поясу","level":"start","primaryMuscles":["back"],"secondaryMuscles":["biceps","shoulders","core"],"cue":"Наклонись за счёт тазобедренных суставов и веди локти к поясу.","requirements":null,"source":"https://makefitness.pro/upragnenia-s-ganteliami-dlia-pohudenia-dlia-mugshin/"}],
  ["dumbbells-biceps-curl",{"id":"dumbbells-biceps-curl","gear":"dumbbells","title":"Подъём лёгких гантелей на бицепс","level":"start","primaryMuscles":["biceps"],"secondaryMuscles":["forearms"],"cue":"Сгибай руки плавно, оставляя локти у боков.","requirements":null,"source":"https://makefitness.pro/upragnenia-s-ganteliami-dlia-pohudenia-dlia-mugshin/"}],
  ["bar-supported-hang",{"id":"bar-supported-hang","gear":"bar","title":"Короткий вис с опорой ног на пол","level":"start","primaryMuscles":["forearms"],"secondaryMuscles":["shoulders","back"],"cue":"Держи перекладину чуть шире плеч и переноси на руки часть веса.","requirements":"Перекладина, с которой стопы достают до пола","source":null}],
  ["bar-supported-scapular-pull",{"id":"bar-supported-scapular-pull","gear":"bar","title":"Движение лопатками в висе с опорой ног","level":"start","primaryMuscles":["back"],"secondaryMuscles":["shoulders","forearms"],"cue":"Оставляя руки прямыми, слегка опусти плечи от ушей и вернись плавно.","requirements":"Перекладина, с которой стопы достают до пола","source":null}],
  ["none-calf-raise",{"id":"none-calf-raise","gear":"none","title":"Подъём на носки стоя","level":"start","primaryMuscles":["calves"],"secondaryMuscles":[],"cue":"Плавно подними пятки и опусти их обратно на пол.","requirements":null,"source":null}],
  ["bar-pull-up",{"id":"bar-pull-up","gear":"bar","title":"Подтягивание в комфортной амплитуде","level":"practiced","primaryMuscles":["back"],"secondaryMuscles":["biceps","forearms","core"],"cue":"Возьмись прямым хватом примерно на ширине плеч и веди локти вниз.","requirements":null,"source":"https://makefitness.pro/mug_split_3_turnik_gant/"}],
  ["bench-sit-to-stand",{"id":"bench-sit-to-stand","gear":"bench","title":"Подъём со скамьи без рывка","level":"start","primaryMuscles":["quads","glutes"],"secondaryMuscles":["core"],"cue":"Поставь стопы под колени и вставай, перенося вес на всю стопу.","requirements":null,"source":null}],
  ["bench-incline-push-up",{"id":"bench-incline-push-up","gear":"bench","title":"Отжимание от устойчивой скамьи","level":"start","primaryMuscles":["chest","triceps"],"secondaryMuscles":["shoulders","core"],"cue":"Опирайся ладонями о скамью и веди грудь к опоре с ровным корпусом.","requirements":null,"source":null}],
  ["bench-seated-knee-raise",{"id":"bench-seated-knee-raise","gear":"bench","title":"Попеременный подъём коленей сидя","level":"start","primaryMuscles":["hipFlexors"],"secondaryMuscles":["core"],"cue":"Сядь ближе к краю, держись за скамью и плавно поднимай по одному колену.","requirements":null,"source":null}],
  ["parallel-supported-hold",{"id":"parallel-supported-hold","gear":"parallel","title":"Упор на брусья с ногами на земле","level":"start","primaryMuscles":["triceps","shoulders"],"secondaryMuscles":["core"],"cue":"Опирайся на ладони, удерживай плечи вдали от ушей и оставляй часть веса на стопах.","requirements":"Брусья, с которых стопы достают до земли","source":null}],
  ["parallel-incline-push-up",{"id":"parallel-incline-push-up","gear":"parallel","title":"Наклонные отжимания от одной перекладины","level":"start","primaryMuscles":["chest","triceps"],"secondaryMuscles":["shoulders","core"],"cue":"Поставь ладони на одну перекладину и приближай к ней грудь с ровным корпусом.","requirements":null,"source":null}],
  ["parallel-supported-dip",{"id":"parallel-supported-dip","gear":"parallel","title":"Неглубокое сгибание рук в упоре с опорой ног","level":"start","primaryMuscles":["triceps","chest"],"secondaryMuscles":["shoulders","core"],"cue":"Слегка согни локти и выпрямись, сохраняя контакт стоп с землёй.","requirements":"Брусья, с которых стопы достают до земли","source":null}]
]);

const workoutPlans = [
  {"id":"none-start","title":"Мягкий старт","gear":"none","level":"start","minutes":6,"warmup":2,"rounds":1,"work":20,"exercises":["none-squat","none-wall-push-up","none-glute-bridge"]},
  {"id":"none-steady","title":"Движение без инвентаря","gear":"none","level":"steady","minutes":10,"warmup":3,"rounds":2,"work":25,"exercises":["none-squat","none-wall-push-up","none-glute-bridge"]},
  {"id":"none-practiced","title":"Круг на всё тело","gear":"none","level":"practiced","minutes":16,"warmup":6,"rounds":3,"work":30,"exercises":["none-squat","none-wall-push-up","none-glute-bridge"]},
  {"id":"band-start","title":"Знакомство с резинкой","gear":"band","level":"start","minutes":9,"warmup":5,"rounds":1,"work":20,"exercises":["band-seated-row","band-side-step","band-pull-apart"]},
  {"id":"band-steady","title":"Круг с резинкой","gear":"band","level":"steady","minutes":14,"warmup":7,"rounds":2,"work":25,"exercises":["band-seated-row","band-side-step","band-pull-apart"]},
  {"id":"band-practiced","title":"Движение с резинкой","gear":"band","level":"practiced","minutes":20,"warmup":10,"rounds":3,"work":30,"exercises":["band-seated-row","band-side-step","band-pull-apart"]},
  {"id":"dumbbells-start","title":"Первые шаги с гантелями","gear":"dumbbells","level":"start","minutes":10,"warmup":6,"rounds":1,"work":20,"exercises":["dumbbells-goblet-squat","dumbbells-bent-over-row","dumbbells-biceps-curl"]},
  {"id":"dumbbells-steady","title":"Круг с лёгкими гантелями","gear":"dumbbells","level":"steady","minutes":16,"warmup":9,"rounds":2,"work":25,"exercises":["dumbbells-goblet-squat","dumbbells-bent-over-row","dumbbells-biceps-curl"]},
  {"id":"dumbbells-practiced","title":"Гантели и контроль движения","gear":"dumbbells","level":"practiced","minutes":22,"warmup":12,"rounds":3,"work":30,"exercises":["dumbbells-goblet-squat","dumbbells-bent-over-row","dumbbells-biceps-curl"]},
  {"id":"bar-start","title":"Знакомство с турником","gear":"bar","level":"start","minutes":8,"warmup":4,"rounds":1,"work":20,"exercises":["bar-supported-hang","bar-supported-scapular-pull","none-calf-raise"]},
  {"id":"bar-steady","title":"Круг у турника","gear":"bar","level":"steady","minutes":12,"warmup":5,"rounds":2,"work":25,"exercises":["bar-supported-hang","bar-supported-scapular-pull","none-calf-raise"]},
  {"id":"bar-practiced","title":"Круг с подтягиваниями","gear":"bar","level":"practiced","minutes":18,"warmup":8,"rounds":3,"work":30,"exercises":["bar-supported-hang","bar-supported-scapular-pull","bar-pull-up"]},
  {"id":"bench-start","title":"Мягкий старт у скамьи","gear":"bench","level":"start","minutes":8,"warmup":4,"rounds":1,"work":20,"exercises":["bench-sit-to-stand","bench-incline-push-up","bench-seated-knee-raise"]},
  {"id":"bench-steady","title":"Круг у скамьи","gear":"bench","level":"steady","minutes":13,"warmup":6,"rounds":2,"work":25,"exercises":["bench-sit-to-stand","bench-incline-push-up","bench-seated-knee-raise"]},
  {"id":"bench-practiced","title":"Три круга у скамьи","gear":"bench","level":"practiced","minutes":18,"warmup":8,"rounds":3,"work":30,"exercises":["bench-sit-to-stand","bench-incline-push-up","bench-seated-knee-raise"]},
  {"id":"parallel-start","title":"Знакомство с брусьями","gear":"parallel","level":"start","minutes":9,"warmup":5,"rounds":1,"work":20,"exercises":["parallel-supported-hold","parallel-incline-push-up","parallel-supported-dip"]},
  {"id":"parallel-steady","title":"Круг у брусьев","gear":"parallel","level":"steady","minutes":14,"warmup":7,"rounds":2,"work":25,"exercises":["parallel-supported-hold","parallel-incline-push-up","parallel-supported-dip"]},
  {"id":"parallel-practiced","title":"Контроль движения на брусьях","gear":"parallel","level":"practiced","minutes":20,"warmup":10,"rounds":3,"work":30,"exercises":["parallel-supported-hold","parallel-incline-push-up","parallel-supported-dip"]}
];
