// ─── Section references ───────────────────────────────────────────────────────

export const mealsSection    = document.getElementById("meals-wrapper");
export const productsSection = document.getElementById("products-section");
export const foodLogSection  = document.getElementById("foodlog-section");

// We wrap the 3 meals sub-sections so we can show/hide them as one unit
// The actual search/categories/recipes sections stay in the DOM always

export function showSection(activeSection) {
  const allSections = [mealsSection, productsSection, foodLogSection];
  allSections.forEach((s) => {
    if (s) s.classList.add("d-none");
  });
  if (activeSection) activeSection.classList.remove("d-none");
}


// ─── Category style presets ───────────────────────────────────────────────────

export const categoryStyles = [
  { bg: "from-emerald-50 to-teal-50 border-emerald-200 hover:border-emerald-400",   iconBg: "from-emerald-400 to-green-500",   icon: "fa-utensils"       },
  { bg: "from-orange-50 to-amber-50 border-orange-200 hover:border-orange-400",     iconBg: "from-orange-400 to-amber-500",    icon: "fa-bowl-food"      },
  { bg: "from-blue-50 to-cyan-50 border-blue-200 hover:border-blue-400",            iconBg: "from-blue-400 to-cyan-500",       icon: "fa-plate-wheat"    },
  { bg: "from-red-50 to-rose-50 border-red-200 hover:border-red-400",               iconBg: "from-red-400 to-rose-500",        icon: "fa-kitchen-set"    },
  { bg: "from-yellow-50 to-lime-50 border-yellow-200 hover:border-yellow-400",      iconBg: "from-yellow-400 to-lime-500",     icon: "fa-bell-concierge" },
  { bg: "from-violet-50 to-purple-50 border-violet-200 hover:border-violet-400",    iconBg: "from-violet-400 to-purple-500",   icon: "fa-star"           },
  { bg: "from-pink-50 to-fuchsia-50 border-pink-200 hover:border-pink-400",         iconBg: "from-pink-400 to-fuchsia-500",    icon: "fa-heart"          },
  { bg: "from-teal-50 to-cyan-50 border-teal-200 hover:border-teal-400",            iconBg: "from-teal-400 to-cyan-500",       icon: "fa-mug-hot"        },
  { bg: "from-indigo-50 to-sky-50 border-indigo-200 hover:border-indigo-400",       iconBg: "from-indigo-400 to-sky-500",      icon: "fa-fire-burner"    },
  { bg: "from-stone-50 to-gray-100 border-stone-200 hover:border-stone-400",        iconBg: "from-stone-400 to-gray-500",      icon: "fa-blender"        },
  { bg: "from-lime-50 to-green-50 border-lime-200 hover:border-lime-400",           iconBg: "from-lime-400 to-green-500",      icon: "fa-seedling"       },
  { bg: "from-amber-50 to-orange-50 border-amber-200 hover:border-amber-400",       iconBg: "from-amber-400 to-orange-500",    icon: "fa-bread-slice"    },
];


// ─── Meal Card ────────────────────────────────────────────────────────────────

export class Meal {
  constructor(meal) {
    this.id       = meal.id        || meal.idMeal;
    this.name     = meal.name      || meal.strMeal     || "Unknown Meal";
    this.category = meal.category  || meal.strCategory || "General";
    this.area     = meal.area      || meal.strArea     || "Unknown";
    this.image    = meal.thumbnail || meal.strMealThumb || "";
  }

  display() {
    const imgSrc = this.image || "https://via.placeholder.com/400x300?text=No+Image";
    return `
      <div
        class="recipe-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group"
        data-meal-id="${this.id}"
      >
        <div class="relative h-48 overflow-hidden">
          <img
            class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            src="${imgSrc}"
            alt="${this.name}"
            loading="lazy"
            onerror="this.src='https://via.placeholder.com/400x300?text=No+Image'"
          />
          <div class="absolute bottom-3 left-3 flex gap-2">
            <span class="px-2 py-1 bg-white/90 backdrop-blur-sm text-xs font-semibold rounded-full text-gray-700">
              ${this.category}
            </span>
            <span class="px-2 py-1 bg-emerald-500 text-xs font-semibold rounded-full text-white">
              ${this.area}
            </span>
          </div>
        </div>
        <div class="p-4">
          <h3 class="text-base font-bold text-gray-900 mb-1 group-hover:text-emerald-600 transition-colors line-clamp-1">
            ${this.name}
          </h3>
          <p class="text-xs text-gray-500 mb-3">Click to view recipe &amp; ingredients</p>
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-gray-900">
              <i class="fa-solid fa-utensils text-emerald-600 mr-1"></i>${this.category}
            </span>
            <span class="font-semibold text-gray-500">
              <i class="fa-solid fa-globe text-blue-500 mr-1"></i>${this.area}
            </span>
          </div>
        </div>
      </div>
    `;
  }
}


// ─── Meal Details ─────────────────────────────────────────────────────────────

export class MealDetails {
  constructor(meal) {
    this.id           = meal.id           || meal.idMeal;
    this.name         = meal.name         || meal.strMeal         || "Unknown Meal";
    this.category     = meal.category     || meal.strCategory     || "General";
    this.area         = meal.area         || meal.strArea         || "Unknown";
    this.image        = meal.thumbnail    || meal.strMealThumb    || "";
    this.instructions = meal.instructions || meal.strInstructions || "";
    this.youtube      = meal.youtube      || meal.strYoutube      || "";
    this.tags         = [];

    const rawTags = meal.tags || meal.strTags || "";
    if (Array.isArray(rawTags)) {
      this.tags = rawTags.filter(Boolean);
    } else if (rawTags) {
      this.tags = rawTags.split(",").map((t) => t.trim()).filter(Boolean);
    }

    // Normalize ingredients - handle both array format and strIngredient1..20 format
    this.ingredients = [];
    if (meal.ingredients && Array.isArray(meal.ingredients)) {
      this.ingredients = meal.ingredients.filter((i) => i && (i.name || i.ingredient));
      // normalize so every item has .name and .measure
      this.ingredients = this.ingredients.map((i) => ({
        name:    i.name    || i.ingredient || "",
        measure: i.measure || i.quantity   || "",
      }));
    } else {
      for (let i = 1; i <= 20; i++) {
        const name    = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];
        if (name && name.trim()) {
          this.ingredients.push({ name: name.trim(), measure: (measure || "").trim() });
        }
      }
    }
  }

  getEmbedUrl() {
    if (!this.youtube) return null;
    const match = this.youtube.match(/(?:v=|youtu\.be\/)([^&]+)/);
    if (!match) return null;
    return `https://www.youtube.com/embed/${match[1]}`;
  }

  buildTags() {
    let html = `
      <span class="px-3 py-1 bg-emerald-500 text-white text-sm font-semibold rounded-full">${this.category}</span>
      <span class="px-3 py-1 bg-blue-500 text-white text-sm font-semibold rounded-full">${this.area}</span>
    `;
    for (let i = 0; i < this.tags.length; i++) {
      html += `<span class="px-3 py-1 bg-purple-500 text-white text-sm font-semibold rounded-full">${this.tags[i]}</span>`;
    }
    return html;
  }

  buildIngredients() {
    if (this.ingredients.length === 0) {
      return `<p class="text-gray-500 col-span-2">No ingredients listed.</p>`;
    }
    let html = "";
    for (let i = 0; i < this.ingredients.length; i++) {
      const ing = this.ingredients[i];
      html += `
        <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-emerald-50 transition-colors">
          <input type="checkbox" class="ingredient-checkbox w-5 h-5 text-emerald-600 rounded border-gray-300" />
          <span class="text-gray-700">
            <span class="font-medium text-gray-900">${ing.measure}</span>${ing.measure ? " " : ""}${ing.name}
          </span>
        </div>
      `;
    }
    return html;
  }

  buildSteps() {
    // Split on newlines or on "STEP N" patterns
    const lines = this.instructions
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length === 0) {
      return `<p class="text-gray-500">No instructions available.</p>`;
    }

    let html = "";
    let stepNum = 0;
    for (let i = 0; i < lines.length; i++) {
      // Skip lines that are just step labels like "STEP 1"
      if (/^step\s*\d+$/i.test(lines[i])) continue;
      stepNum++;
      html += `
        <div class="flex gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors">
          <div class="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
            ${stepNum}
          </div>
          <p class="text-gray-700 leading-relaxed pt-2">${lines[i]}</p>
        </div>
      `;
    }
    return html;
  }

  display() {
    const embedUrl = this.getEmbedUrl();
    const imgSrc   = this.image || "https://via.placeholder.com/800x400?text=No+Image";

    const videoSection = embedUrl ? `
      <div class="bg-white rounded-2xl shadow-lg p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <i class="fa-solid fa-video text-red-500"></i> Video Tutorial
        </h2>
        <div class="relative aspect-video rounded-xl overflow-hidden bg-gray-100">
          <iframe
            src="${embedUrl}"
            class="absolute inset-0 w-full h-full"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>
      </div>
    ` : "";

    return `
      <button
        id="back-to-meals-btn"
        class="flex items-center gap-2 text-gray-600 hover:text-emerald-600 font-medium mb-6 transition-colors"
      >
        <i class="fa-solid fa-arrow-left"></i>
        <span>Back to Recipes</span>
      </button>

      <div class="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
        <div class="relative h-80 md:h-96">
          <img src="${imgSrc}" alt="${this.name}" class="w-full h-full object-cover"
               onerror="this.src='https://via.placeholder.com/800x400?text=No+Image'" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
          <div class="absolute bottom-0 left-0 right-0 p-8">
            <div class="flex items-center gap-3 mb-3 flex-wrap">
              ${this.buildTags()}
            </div>
            <h1 class="text-3xl md:text-4xl font-bold text-white mb-2">${this.name}</h1>
            <div class="flex items-center gap-6 text-white/90">
              <span class="flex items-center gap-2"><i class="fa-solid fa-utensils"></i> ${this.category}</span>
              <span class="flex items-center gap-2"><i class="fa-solid fa-globe"></i> ${this.area}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap gap-3 mb-8">
        <button
          id="log-meal-btn"
          class="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all"
          data-meal-id="${this.id}"
          data-meal-name="${this.name}"
          data-meal-image="${imgSrc}"
          data-meal-category="${this.category}"
        >
          <i class="fa-solid fa-clipboard-list mr-1"></i>
          Log This Meal
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-2 space-y-8">

          <div class="bg-white rounded-2xl shadow-lg p-6">
            <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <i class="fa-solid fa-list-check text-emerald-600"></i>
              Ingredients
              <span class="text-sm font-normal text-gray-500 ml-auto">${this.ingredients.length} items</span>
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              ${this.buildIngredients()}
            </div>
          </div>

          <div class="bg-white rounded-2xl shadow-lg p-6">
            <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <i class="fa-solid fa-shoe-prints text-emerald-600"></i>
              Instructions
            </h2>
            <div class="space-y-4">
              ${this.buildSteps()}
            </div>
          </div>

          ${videoSection}
        </div>

        <div class="space-y-6">
          <div class="bg-white rounded-2xl shadow-lg p-6 sticky top-24">
            <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <i class="fa-solid fa-chart-pie text-emerald-600"></i>
              Nutrition Facts
            </h2>
            <p class="text-sm text-gray-500 mb-4">Per serving (estimated)</p>
            <div class="text-center py-4 mb-4 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl">
              <p class="text-sm text-gray-600">Calories per serving</p>
              <p class="text-4xl font-bold text-emerald-600">~400</p>
              <p class="text-xs text-gray-500 mt-1">Varies by serving size</p>
            </div>
            <p class="text-xs text-gray-400 text-center">
              Detailed nutrition data is not available from this recipe source.
            </p>
            <div class="mt-6 pt-6 border-t border-gray-100">
              <h3 class="text-sm font-semibold text-gray-900 mb-3">Quick Ingredient List</h3>
              <ul class="space-y-1">
                ${this.ingredients.slice(0, 6).map((ing) => `
                  <li class="text-xs text-gray-600 flex items-center gap-2">
                    <i class="fa-solid fa-circle text-emerald-400" style="font-size:6px"></i>
                    ${ing.measure ? ing.measure + " " : ""}${ing.name}
                  </li>
                `).join("")}
                ${this.ingredients.length > 6
                  ? `<li class="text-xs text-gray-400 italic">...and ${this.ingredients.length - 6} more</li>`
                  : ""}
              </ul>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}


// ─── Product Card ─────────────────────────────────────────────────────────────

export class Product {
  constructor(product) {
    this.barcode    = product.barcode    || product.code         || "";
    this.name       = product.name       || product.product_name || "Unknown Product";
    this.brand      = product.brand      || product.brands       || "";
    this.image      = product.image      || product.image_url    || "";
    this.nutriScore = (product.nutriScore || product.nutriscore_grade || "").toLowerCase();
    this.novaGroup  = product.novaGroup  || product.nova_group   || "";
    this.quantity   = product.quantity   || "";

    // Normalize nutrition - the API may nest it under .nutrition or .nutriments
    const n       = product.nutrition || product.nutriments || {};
    this.calories = n.calories     || n["energy-kcal_100g"] || n.energy_kcal_100g || n.energy_100g || 0;
    this.protein  = n.protein      || n.proteins_100g       || 0;
    this.carbs    = n.carbs        || n.carbohydrates_100g  || 0;
    this.fat      = n.fat          || n.fat_100g            || 0;
    this.sugar    = n.sugar        || n.sugars_100g         || 0;

    // Sometimes the API puts calories directly on the product
    if (!this.calories && product.calories) this.calories = product.calories;
  }

  getNutriScoreColor() {
    const colors = { a: "bg-green-500", b: "bg-lime-500", c: "bg-yellow-500", d: "bg-orange-500", e: "bg-red-500" };
    return colors[this.nutriScore] || "bg-gray-400";
  }

  getNovaColor() {
    const colors = { 1: "bg-green-500", 2: "bg-lime-500", 3: "bg-orange-500", 4: "bg-red-500" };
    return colors[String(this.novaGroup)] || "bg-gray-400";
  }

  fmt(val) {
    if (!val || val === 0) return "—";
    return Math.round(val * 10) / 10 + "g";
  }

  display() {
    const scoreColor = this.getNutriScoreColor();
    const novaColor  = this.getNovaColor();
    const scoreLabel = this.nutriScore ? `Nutri-Score ${this.nutriScore.toUpperCase()}` : "No Score";
    const imgSrc     = this.image || "https://via.placeholder.com/200x150?text=No+Image";

    return `
      <div
        class="product-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all group"
        data-barcode="${this.barcode}"
      >
        <div class="relative h-40 bg-gray-100 flex items-center justify-center overflow-hidden">
          <img
            class="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
            src="${imgSrc}"
            alt="${this.name}"
            loading="lazy"
            onerror="this.src='https://via.placeholder.com/200x150?text=No+Image'"
          />
          <div class="${scoreColor} absolute top-2 left-2 text-white text-xs font-bold px-2 py-1 rounded uppercase">
            ${scoreLabel}
          </div>
          ${this.novaGroup ? `
            <div
              class="${novaColor} absolute top-2 right-2 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center"
              title="NOVA Group ${this.novaGroup}"
            >
              ${this.novaGroup}
            </div>
          ` : ""}
        </div>

        <div class="p-4">
          ${this.brand ? `<p class="text-xs text-emerald-600 font-semibold mb-1 truncate">${this.brand}</p>` : ""}
          <h3 class="font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-emerald-600 transition-colors text-sm">
            ${this.name}
          </h3>

          <div class="flex items-center gap-3 text-xs text-gray-500 mb-3 flex-wrap">
            ${this.quantity ? `<span><i class="fa-solid fa-weight-scale mr-1"></i>${this.quantity}</span>` : ""}
            ${this.calories ? `<span><i class="fa-solid fa-fire mr-1"></i>${Math.round(this.calories)} kcal/100g</span>` : ""}
          </div>

          <div class="grid grid-cols-4 gap-1 text-center mb-3">
            <div class="bg-emerald-50 rounded p-1.5">
              <p class="text-xs font-bold text-emerald-700">${this.fmt(this.protein)}</p>
              <p class="text-[10px] text-gray-500">Protein</p>
            </div>
            <div class="bg-blue-50 rounded p-1.5">
              <p class="text-xs font-bold text-blue-700">${this.fmt(this.carbs)}</p>
              <p class="text-[10px] text-gray-500">Carbs</p>
            </div>
            <div class="bg-purple-50 rounded p-1.5">
              <p class="text-xs font-bold text-purple-700">${this.fmt(this.fat)}</p>
              <p class="text-[10px] text-gray-500">Fat</p>
            </div>
            <div class="bg-orange-50 rounded p-1.5">
              <p class="text-xs font-bold text-orange-700">${this.fmt(this.sugar)}</p>
              <p class="text-[10px] text-gray-500">Sugar</p>
            </div>
          </div>

          <button
            class="add-product-to-log w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg transition-all border border-emerald-200"
            data-barcode="${this.barcode}"
            data-name="${this.name}"
            data-brand="${this.brand}"
            data-image="${imgSrc}"
            data-calories="${this.calories || 0}"
            data-protein="${this.protein || 0}"
            data-carbs="${this.carbs || 0}"
            data-fat="${this.fat || 0}"
          >
            <i class="fa-solid fa-plus mr-1"></i> Add to Food Log
          </button>
        </div>
      </div>
    `;
  }
}