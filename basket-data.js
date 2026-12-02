"use strict";

// Shelf prices and SKUs from one Moscow outlet, checked on 2026-12-01.
// The first three SKUs were also recorded in yesterday's recipe snapshot.
const basketSnapshot = { date: "2026-12-01", address: "ул. Молостовых, 17, к. 1" };
const basketStorageKey = "level-up-next.basket.v1";
function basketProduct(product, pack, unit, rubles, slug) {
  return { product, pack, unit, rubles, url: `https://magnit.ru/product/${slug}?shopCode=777922&shopType=1` };
}
const [basketBuckwheat, basketVegetables, basketOil] = verifiedMoscowPrices.magnit["buckwheat-vegetables"].lines;
const basketProducts = {
  "гречка": basketBuckwheat,
  "замороженные овощи": basketVegetables,
  "растительное масло": basketOil,
  "рис": basketProduct("Рис круглый фасованный", 800, "г", 40.99, "3152910003-ris-kruglyy-fasovannyy-800g"),
  "макароны": basketProduct("Рожки «Моя цена»", 400, "г", 18.99, "1000167072-makarony_moya_tsena_rozhki_400g"),
  "помидоры": basketProduct("Томаты черри «М Свежесть»", 250, "г", 93.99, "9009072607-tomaty_cherri_250g"),
  "сыр": basketProduct("Сыр «Николаевские сыроварни» Российский", 180, "г", 149.99, "1000531310-nikolaevskie_syrovarni_syr_rossiyskiy_50_180g"),
  "яйца": basketProduct("Куриное яйцо С2", 10, "шт.", 82.99, "2047000007-yaytso-stolovoe-s2-10sht-v-assortimente"),
  "зелень": basketProduct("Укроп в горшочке", 30, "г", 99.99, "1000278967-ukrop_v_gorshochke"),
  "соль": basketProduct("Соль поваренная мелкая", 1000, "г", 54.99, "1000041692-kulina_sol_vyvarochnaya_pishchevaya_ekstra_1kg_khlebzernoprodukt_ooo_10"),
  "молоко": basketProduct("Молоко «Простоквашино» 2,5%", 930, "мл", 99.99, "1899800733-moloko_prostokvashino_pasterizovannoe_2_5_930ml"),
  "сливочное масло": basketProduct("Масло «Магнит» Крестьянское", 180, "г", 109.99, "1855599920-magnit_maslo_krestyanskoe_v_s_72_5_gost_180g_12"),
};
const basketPairs = [
  ["buckwheat-vegetables", "vegetable-rice"],
  ["tomato-pasta", "rf-64770"],
  ["tomato-pasta", "rf-159126"],
].map(ids => ids.map(id => dinnerRecipes.find(recipe => recipe.id === id)));

function basketRecipeLines(recipe) {
  return recipe.ingredients.filter(item => item.name.toLowerCase() !== "вода").map(item => {
    const name = item.name.toLowerCase() === "твёрдый сыр" ? "сыр" : item.name.toLowerCase();
    const [amount, ...parts] = item.quantity.split(" ");
    const used = Number(amount) * (parts.join(" ") === "ч. л." ? 5 : 1);
    return { ...basketProducts[name], name, used };
  });
}

for (const recipe of new Set(basketPairs.flat())) {
  verifiedMoscowPrices.magnit[recipe.id] ??= { ...basketSnapshot, lines: basketRecipeLines(recipe) };
}
