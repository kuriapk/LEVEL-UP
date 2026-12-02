"use strict";

// Each snapshot uses one verified Moscow outlet and the displayed prices for
// full packages. Amounts used here are grams or millilitres as indicated.
const verifiedMoscowPrices = {
  magnit: {
    "buckwheat-vegetables": {
      date: "2026-11-30",
      address: "ул. Молостовых, 17, к. 1",
      lines: [
        { used: 75, pack: 800, rubles: 62.99, unit: "г", product: "Гречневая крупа первого сорта",
          url: "https://magnit.ru/product/3152910002-krupa_grechnevaya_1_sort_fasovannaya_800g?shopCode=777922&shopType=1" },
        { used: 150, pack: 400, rubles: 188.99, unit: "г", product: "Овощи по-деревенски «4 Сезона»",
          url: "https://magnit.ru/product/1498900021-ovoshchi_4_sezona_po_derevenski_400g?shopCode=777922&shopType=1" },
        { used: 5, pack: 900, rubles: 99.99, unit: "мл", product: "Масло подсолнечное",
          url: "https://magnit.ru/product/1000029331-maslo_podsolnechnoe_rafinirovannoe_dezodorirovannoe_900ml?shopCode=777922&shopType=1" },
      ],
    },
  },
  dixy: {
    "buckwheat-vegetables": {
      date: "2026-11-30",
      address: "ул. Южнобутовская, 97",
      note: "В снимке есть акционные цены.",
      lines: [
        { used: 75, pack: 900, rubles: 34.99, unit: "г", product: "Крупа гречневая ядрица",
          url: "https://dixy.ru/product/krupa-grechnevaya-yadritsa-v-assortimente-900g-2000219613/" },
        { used: 150, pack: 400, rubles: 119.90, unit: "г", product: "Смесь «Круглое лето» Мексиканская",
          url: "https://dixy.ru/product/smes-ovoshchnaya-krugloe-leto-meksikanskaya-zamorojennaya-400g-2000270044/" },
        { used: 5, pack: 900, rubles: 99.99, unit: "мл", product: "Масло подсолнечное ГОСТ",
          url: "https://dixy.ru/product/maslo-podsolnechnoe-rafinirovannoe-gost-v-assortimente-09l-2000210260/" },
      ],
    },
  },
};
