"use strict";

const dishPhotos = {
  "rf-164820": {
    "path": "assets/dishes/rf-164820.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=164820"
  },
  "rf-159126": {
    "path": "assets/dishes/rf-159126.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=159126"
  },
  "rf-167874": {
    "path": "assets/dishes/rf-167874.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=167874"
  },
  "rf-125343": {
    "path": "assets/dishes/rf-125343.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=125343"
  },
  "rf-160971": {
    "path": "assets/dishes/rf-160971.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=160971"
  },
  "rf-87389": {
    "path": "assets/dishes/rf-87389.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=87389"
  },
  "rf-174147": {
    "path": "assets/dishes/rf-174147.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=174147"
  },
  "rf-146744": {
    "path": "assets/dishes/rf-146744.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=146744"
  },
  "rf-90960": {
    "path": "assets/dishes/rf-90960.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=90960"
  },
  "rf-161070": {
    "path": "assets/dishes/rf-161070.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=161070"
  },
  "rf-158269": {
    "path": "assets/dishes/rf-158269.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=158269"
  },
  "rf-120115": {
    "path": "assets/dishes/rf-120115.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=120115"
  },
  "rf-124397": {
    "path": "assets/dishes/rf-124397.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=124397"
  },
  "rf-143561": {
    "path": "assets/dishes/rf-143561.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=143561"
  },
  "rf-155649": {
    "path": "assets/dishes/rf-155649.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=155649"
  },
  "rf-144670": {
    "path": "assets/dishes/rf-144670.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=144670"
  },
  "rf-156545": {
    "path": "assets/dishes/rf-156545.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=156545"
  },
  "rf-165298": {
    "path": "assets/dishes/rf-165298.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=165298"
  },
  "rf-171234": {
    "path": "assets/dishes/rf-171234.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=171234"
  },
  "rf-9733": {
    "path": "assets/dishes/rf-9733.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=9733"
  },
  "rf-171156": {
    "path": "assets/dishes/rf-171156.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=171156"
  },
  "rf-163235": {
    "path": "assets/dishes/rf-163235.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=163235"
  },
  "rf-161288": {
    "path": "assets/dishes/rf-161288.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=161288"
  },
  "rf-120477": {
    "path": "assets/dishes/rf-120477.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=120477"
  },
  "rf-176269": {
    "path": "assets/dishes/rf-176269.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=176269"
  },
  "rf-158016": {
    "path": "assets/dishes/rf-158016.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=158016"
  },
  "rf-137412": {
    "path": "assets/dishes/rf-137412.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=137412"
  },
  "rf-154249": {
    "path": "assets/dishes/rf-154249.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=154249"
  },
  "rf-120754": {
    "path": "assets/dishes/rf-120754.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=120754"
  },
  "rf-138158": {
    "path": "assets/dishes/rf-138158.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=138158"
  },
  "rf-159223": {
    "path": "assets/dishes/rf-159223.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=159223"
  },
  "rf-132024": {
    "path": "assets/dishes/rf-132024.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=132024"
  },
  "rf-128919": {
    "path": "assets/dishes/rf-128919.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=128919"
  },
  "rf-135715": {
    "path": "assets/dishes/rf-135715.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=135715"
  },
  "rf-135760": {
    "path": "assets/dishes/rf-135760.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=135760"
  },
  "rf-125907": {
    "path": "assets/dishes/rf-125907.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=125907"
  },
  "rf-139903": {
    "path": "assets/dishes/rf-139903.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=139903"
  },
  "rf-2474": {
    "path": "assets/dishes/rf-2474.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=2474"
  },
  "rf-158950": {
    "path": "assets/dishes/rf-158950.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=158950"
  },
  "rf-122746": {
    "path": "assets/dishes/rf-122746.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=122746"
  },
  "rf-120540": {
    "path": "assets/dishes/rf-120540.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=120540"
  },
  "rf-161586": {
    "path": "assets/dishes/rf-161586.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=161586"
  },
  "rf-141900": {
    "path": "assets/dishes/rf-141900.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=141900"
  },
  "rf-123482": {
    "path": "assets/dishes/rf-123482.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=123482"
  },
  "rf-170429": {
    "path": "assets/dishes/rf-170429.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=170429"
  },
  "banana-oats": {
    "path": "assets/dishes/banana-oats.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=153050"
  },
  "tomato-pasta": {
    "path": "assets/dishes/tomato-pasta.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=169060"
  },
  "vegetable-rice": {
    "path": "assets/dishes/vegetable-rice.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=130705"
  },
  "rf-64770": {
    "path": "assets/dishes/rf-64770.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=132543"
  },
  "rf-2501": {
    "path": "assets/dishes/rf-2501.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=156545"
  },
  "rf-13077": {
    "path": "assets/dishes/rf-13077.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=172988"
  },
  "apple-yogurt": {
    "path": "assets/dishes/apple-yogurt.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=167601"
  },
  "bean-salad": {
    "path": "assets/dishes/bean-salad.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=164866"
  },
  "buckwheat-vegetables": {
    "path": "assets/dishes/buckwheat-vegetables.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=161288"
  },
  "cheese-toast": {
    "path": "assets/dishes/cheese-toast.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=141061"
  },
  "chickpea-couscous": {
    "path": "assets/dishes/chickpea-couscous.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=174147"
  },
  "rf-49927": {
    "path": "assets/dishes/rf-49927.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=159223"
  },
  "rf-71578": {
    "path": "assets/dishes/rf-71578.jpg",
    "source": "https://www.russianfood.com/recipes/recipe.php?rid=170429"
  }
};

for (const { id } of longDinnerRecipes) {
  dishPhotos[id] = { path: `assets/dishes-long/${id}.webp`, generated: true };
}
