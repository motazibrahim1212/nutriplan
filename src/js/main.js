import {
  Meal,
  MealDetails,
  Product,
} from "./ui.js";

import {
  getRandomMeals,
  getCategories,
  getMealsByCategory,
  searchMealByName,
  showMealDetails,
  searchProducts,
  getProductByBarcode,
  getProductsByCategory,
} from "./apis.js";

const state = {
  currentSection: "recipes",
  recipes: [],
  categories: [],
  selectedMeal: null,
  foodLog: [],
  products: [],
  filters: {
    recipeQuery: "",
    productQuery: "",
    productCategory: "",
    nutriScore: "",
  },
  cache: {
    meals: new Map(),
    mealDetails: new Map(),
    categories: null,
    products: new Map(),
  },
  loadingCount: 0,
  loadingStartedAt: 0,
};

const FOOD_LOG_KEY = "nutriplan_food_log";
const LOADING_MIN_MS = 350;
const TRANSITION_MS = 220;

const dom = {
  loadingOverlay: document.getElementById("app-loading-overlay"),
  headerTitle: document.querySelector("#header h1"),
  headerSubtitle: document.querySelector("#header p"),
  searchFiltersSection: document.getElementById("search-filters-section"),
  mealCategoriesSection: document.getElementById("meal-categories-section"),
  allRecipesSection: document.getElementById("all-recipes-section"),
  mealDetailsContainer: document.getElementById("meal-details-container"),
  productsSection: document.getElementById("products-section"),
  foodLogSection: document.getElementById("foodlog-section"),
  recipesGrid: document.getElementById("recipes-grid"),
  categoriesGrid: document.getElementById("categories-grid"),
  recipesCount: document.getElementById("recipes-count"),
  searchInput: document.getElementById("search-input"),
  recipeFilters: document.getElementById("search-filters-section"),
  productsGrid: document.getElementById("products-grid"),
  productsCount: document.getElementById("products-count"),
  productSearchInput: document.getElementById("product-search-input"),
  searchProductBtn: document.getElementById("search-product-btn"),
  barcodeInput: document.getElementById("barcode-input"),
  lookupBarcodeBtn: document.getElementById("lookup-barcode-btn"),
  productCategoriesEl: document.getElementById("product-categories"),
  loggedItemsList: document.getElementById("logged-items-list"),
  clearFoodlogBtn: document.getElementById("clear-foodlog"),
  todaySection: document.getElementById("foodlog-today-section"),
  weeklyChartEl: document.getElementById("weekly-chart"),
  foodlogDate: document.getElementById("foodlog-date"),
  recipeNav: document.getElementById("receipeLink"),
  scannerNav: document.getElementById("scanner"),
  foodlogNav: document.getElementById("foodLog"),
  sidebar: document.getElementById("sidebar"),
  sidebarOverlay: document.getElementById("sidebar-overlay"),
  sidebarCloseBtn: document.getElementById("sidebar-close-btn"),
  headerMenuBtn: document.getElementById("header-menu-btn"),
  gridViewBtn: document.getElementById("grid-view-btn"),
  listViewBtn: document.getElementById("list-view-btn"),
};

const sectionGroups = {
  recipes: [dom.searchFiltersSection, dom.mealCategoriesSection, dom.allRecipesSection],
  details: [dom.mealDetailsContainer],
  products: [dom.productsSection],
  foodLog: [dom.foodLogSection],
};

function sanitize(value) {
  const div = document.createElement("div");
  div.textContent = value ?? "";
  return div.innerHTML;
}

function normalize(value) {
  return String(value ?? "").toLowerCase().trim();
}

function closeSidebar() {
  dom.sidebar?.classList.remove("sidebar-open");
  dom.sidebarOverlay?.classList.remove("active");
}

function openSidebar() {
  dom.sidebar?.classList.add("sidebar-open");
  dom.sidebarOverlay?.classList.add("active");
}

function updateHeader(title, subtitle) {
  if (dom.headerTitle) dom.headerTitle.textContent = title;
  if (dom.headerSubtitle) dom.headerSubtitle.textContent = subtitle;
}

function prepareSectionElement(element) {
  if (!element) return;
  element.classList.add("transition-opacity", "duration-300");
}

Object.values(sectionGroups).flat().forEach(prepareSectionElement);

function setVisible(element, isVisible) {
  if (!element) return;
  if (isVisible) {
    element.classList.remove("d-none");
    element.style.display = "";
    element.style.opacity = "0";
    requestAnimationFrame(() => {
      element.style.opacity = "1";
    });
  } else {
    element.style.opacity = "0";
    setTimeout(() => {
      element.classList.add("d-none");
      element.style.display = "none";
    }, TRANSITION_MS);
  }
}

function showSection(sectionName) {
  const nextSections = sectionGroups[sectionName] || sectionGroups.recipes;
  for (const [name, sections] of Object.entries(sectionGroups)) {
    for (const section of sections) {
      setVisible(section, name === sectionName);
    }
  }
  state.currentSection = sectionName;

  if (sectionName === "recipes") {
    updateHeader("Meals & Recipes", "Discover delicious and nutritious recipes tailored for you");
  } else if (sectionName === "details") {
    updateHeader("Meal Details", "View ingredients, instructions, and nutrition details");
  } else if (sectionName === "products") {
    updateHeader("Product Scanner", "Search packaged foods and scan barcodes for nutrition info");
  } else if (sectionName === "foodLog") {
    updateHeader("Food Log", "Track and monitor your daily nutrition intake");
    renderFoodLog();
  }

  if (nextSections[0]) window.scrollTo({ top: 0, behavior: "smooth" });
}

function showLoading() {
  state.loadingCount += 1;
  state.loadingStartedAt = state.loadingStartedAt || Date.now();
  if (!dom.loadingOverlay) return;
  dom.loadingOverlay.style.display = "flex";
  dom.loadingOverlay.classList.remove("d-none");
  requestAnimationFrame(() => {
    dom.loadingOverlay.style.opacity = "1";
  });
}

function hideLoading() {
  state.loadingCount = Math.max(0, state.loadingCount - 1);
  if (state.loadingCount > 0 || !dom.loadingOverlay) return;

  const elapsed = Date.now() - state.loadingStartedAt;
  const delay = Math.max(0, LOADING_MIN_MS - elapsed);
  setTimeout(() => {
    dom.loadingOverlay.style.opacity = "0";
    setTimeout(() => {
      dom.loadingOverlay.style.display = "none";
      state.loadingStartedAt = 0;
    }, 500);
  }, delay);
}

async function withLoading(task) {
  showLoading();
  try {
    return await task();
  } finally {
    hideLoading();
  }
}

function showRecipesLoading() {
  if (!dom.recipesGrid) return;
  dom.recipesGrid.innerHTML = Array.from({ length: 8 }, () => `
    <div class="bg-white rounded-xl overflow-hidden shadow-sm animate-pulse">
      <div class="h-48 bg-gray-200"></div>
      <div class="p-4 space-y-3">
        <div class="h-4 bg-gray-200 rounded w-3/4"></div>
        <div class="h-3 bg-gray-200 rounded w-1/2"></div>
      </div>
    </div>
  `).join("");
}

function renderMeals(meals) {
  const list = Array.isArray(meals) ? meals.filter(Boolean) : [];
  if (!dom.recipesGrid) return;
  if (list.length === 0) {
    dom.recipesGrid.innerHTML = `
      <div class="col-span-4 text-center py-16 text-gray-400">
        <i class="fa-solid fa-bowl-food text-5xl mb-4"></i>
        <p class="text-lg font-medium">No recipes found</p>
        <p class="text-sm">Try a different search or category</p>
      </div>
    `;
  } else {
    dom.recipesGrid.innerHTML = list.map((meal) => new Meal(meal).display()).join("");
  }
  if (dom.recipesCount) {
    dom.recipesCount.textContent = `Showing ${list.length} recipe${list.length === 1 ? "" : "s"}`;
  }
}

function mealMatchesQuery(meal, query) {
  const q = normalize(query);
  if (!q) return true;
  const fields = [
    meal.name,
    meal.strMeal,
    meal.category,
    meal.strCategory,
    meal.area,
    meal.strArea,
  ];
  if (Array.isArray(meal.ingredients)) {
    for (const ingredient of meal.ingredients) {
      fields.push(ingredient.name, ingredient.ingredient);
    }
  }
  for (let i = 1; i <= 20; i++) {
    fields.push(meal[`strIngredient${i}`]);
  }
  return fields.some((field) => normalize(field).includes(q));
}

function renderCategories(categories) {
  if (!dom.categoriesGrid) return;
  const categoryStyles = [
    { bg: "from-emerald-50 to-teal-50 border-emerald-200 hover:border-emerald-400", iconBg: "from-emerald-400 to-green-500", icon: "fa-utensils" },
    { bg: "from-orange-50 to-amber-50 border-orange-200 hover:border-orange-400", iconBg: "from-orange-400 to-amber-500", icon: "fa-bowl-food" },
    { bg: "from-blue-50 to-cyan-50 border-blue-200 hover:border-blue-400", iconBg: "from-blue-400 to-cyan-500", icon: "fa-plate-wheat" },
    { bg: "from-red-50 to-rose-50 border-red-200 hover:border-red-400", iconBg: "from-red-400 to-rose-500", icon: "fa-kitchen-set" },
    { bg: "from-yellow-50 to-lime-50 border-yellow-200 hover:border-yellow-400", iconBg: "from-yellow-400 to-lime-500", icon: "fa-bell-concierge" },
    { bg: "from-violet-50 to-purple-50 border-violet-200 hover:border-violet-400", iconBg: "from-violet-400 to-purple-500", icon: "fa-cloche" },
  ];
  dom.categoriesGrid.innerHTML = categories.slice(0, 12).map((cat, index) => {
    const category = cat.strCategory || cat.name || cat;
    const style = categoryStyles[index % categoryStyles.length];
    return `
      <div class="category-card bg-gradient-to-br ${style.bg} rounded-xl p-3 border hover:shadow-md cursor-pointer transition-all group" data-category="${sanitize(category)}">
        <div class="flex items-center gap-2.5">
          <div class="text-white w-9 h-9 bg-gradient-to-br ${style.iconBg} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
            <i class="fa-solid ${style.icon}"></i>
          </div>
          <div><h3 class="text-sm font-bold text-gray-900">${sanitize(category)}</h3></div>
        </div>
      </div>
    `;
  }).join("");
}

async function loadInitialMeals() {
  showRecipesLoading();
  await withLoading(async () => {
    const cacheKey = "random";
    if (!state.cache.meals.has(cacheKey)) {
      state.cache.meals.set(cacheKey, await getRandomMeals());
    }
    state.recipes = state.cache.meals.get(cacheKey) || [];
    renderMeals(state.recipes);
  });
}

async function loadMealsByCategory(category) {
  showRecipesLoading();
  await withLoading(async () => {
    const cacheKey = `category:${category}`;
    if (!state.cache.meals.has(cacheKey)) {
      state.cache.meals.set(cacheKey, await getMealsByCategory(category));
    }
    state.recipes = state.cache.meals.get(cacheKey) || [];
    state.filters.recipeQuery = "";
    if (dom.searchInput) dom.searchInput.value = "";
    renderMeals(state.recipes);
  });
}

async function searchRecipes(query) {
  state.filters.recipeQuery = query;
  const localResults = state.recipes.filter((meal) => mealMatchesQuery(meal, query));
  renderMeals(localResults);

  if (query.length < 2 || localResults.length > 0) return;

  try {
    const cacheKey = `search:${query.toLowerCase()}`;
    if (!state.cache.meals.has(cacheKey)) {
      state.cache.meals.set(cacheKey, await searchMealByName(query));
    }
    renderMeals(state.cache.meals.get(cacheKey) || []);
  } catch (error) {
    console.error("Recipe search failed:", error);
    renderMeals([]);
  }
}

async function showMealDetailsById(mealId) {
  showSection("details");
  if (!dom.mealDetailsContainer) return;
  dom.mealDetailsContainer.innerHTML = `
    <div class="flex items-center justify-center py-32">
      <div class="text-center">
        <div class="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p class="text-gray-500">Loading recipe...</p>
      </div>
    </div>
  `;

  await withLoading(async () => {
    if (!state.cache.mealDetails.has(mealId)) {
      state.cache.mealDetails.set(mealId, await showMealDetails(mealId));
    }
    state.selectedMeal = state.cache.mealDetails.get(mealId);
    dom.mealDetailsContainer.innerHTML = state.selectedMeal
      ? new MealDetails(state.selectedMeal).display()
      : `<div class="text-center py-20 text-gray-400"><p class="text-lg font-medium">Recipe not found</p></div>`;
  });
}

function showProductLoading() {
  if (!dom.productsGrid) return;
  dom.productsGrid.innerHTML = `
    <div class="col-span-4 flex items-center justify-center py-16 text-emerald-600">
      <div class="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mr-3"></div>
      <span class="font-semibold">Loading products...</span>
    </div>
  `;
  if (dom.productsCount) dom.productsCount.textContent = "Loading products...";
}

function filteredProducts(products = state.products) {
  if (!state.filters.nutriScore) return products;
  return products.filter((product) => normalize(product.nutriscore_grade || product.nutriScore) === state.filters.nutriScore);
}

function renderProducts(products = state.products) {
  const list = filteredProducts(products);
  if (!dom.productsGrid) return;
  if (list.length === 0) {
    dom.productsGrid.innerHTML = `
      <div class="col-span-4 text-center py-16 text-gray-400">
        <i class="fa-solid fa-magnifying-glass text-5xl mb-4"></i>
        <p class="text-lg font-medium">No Products Found</p>
        <p class="text-sm">Try a different search, category, barcode, or Nutri-Score.</p>
      </div>
    `;
  } else {
    dom.productsGrid.innerHTML = list.map((product) => new Product(product).display()).join("");
  }
  if (dom.productsCount) {
    dom.productsCount.textContent = `${list.length} product${list.length === 1 ? "" : "s"} found`;
  }
}

function renderProductError() {
  if (!dom.productsGrid) return;
  dom.productsGrid.innerHTML = `
    <div class="col-span-4 text-center py-16 text-red-400">
      <i class="fa-solid fa-triangle-exclamation text-5xl mb-4"></i>
      <p class="text-lg font-medium">Could not load products</p>
      <p class="text-sm">Please check your connection and try again.</p>
    </div>
  `;
  if (dom.productsCount) dom.productsCount.textContent = "Product search failed";
}

async function searchProductList(query) {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    renderProducts([]);
    return;
  }
  state.filters.productQuery = cleanQuery;
  showProductLoading();
  await withLoading(async () => {
    try {
      const cacheKey = `product-search:${cleanQuery.toLowerCase()}`;
      if (!state.cache.products.has(cacheKey)) {
        const data = await searchProducts(cleanQuery);
        state.cache.products.set(cacheKey, data.results || []);
      }
      state.products = state.cache.products.get(cacheKey);
      renderProducts();
    } catch (error) {
      console.error("Product search failed:", error);
      renderProductError();
    }
  });
}

async function lookupBarcode(barcode) {
  const cleanBarcode = barcode.trim();
  if (!cleanBarcode) {
    renderProducts([]);
    return;
  }
  showProductLoading();
  await withLoading(async () => {
    try {
      const cacheKey = `barcode:${cleanBarcode}`;
      if (!state.cache.products.has(cacheKey)) {
        const product = await getProductByBarcode(cleanBarcode);
        state.cache.products.set(cacheKey, product ? [product] : []);
      }
      state.products = state.cache.products.get(cacheKey);
      renderProducts();
    } catch (error) {
      console.error("Barcode lookup failed:", error);
      renderProductError();
    }
  });
}

async function loadProductsByCategory(category) {
  state.filters.productCategory = category;
  showProductLoading();
  await withLoading(async () => {
    try {
      const cacheKey = `product-category:${category.toLowerCase()}`;
      if (!state.cache.products.has(cacheKey)) {
        state.cache.products.set(cacheKey, await getProductsByCategory(category));
      }
      state.products = state.cache.products.get(cacheKey);
      renderProducts();
    } catch (error) {
      console.error("Product category failed:", error);
      renderProductError();
    }
  });
}

function loadFoodLog() {
  try {
    state.foodLog = JSON.parse(localStorage.getItem(FOOD_LOG_KEY) || "[]");
  } catch {
    state.foodLog = [];
  }
}

function saveFoodLog() {
  localStorage.setItem(FOOD_LOG_KEY, JSON.stringify(state.foodLog));
}

function estimatedMealNutrition(meal) {
  const ingredientCount = Array.from({ length: 20 }, (_, index) => meal?.[`strIngredient${index + 1}`]).filter(Boolean).length;
  const calories = Math.max(280, Math.min(650, 300 + ingredientCount * 18));
  return {
    calories,
    protein: Math.round(calories * 0.075),
    carbs: Math.round(calories * 0.11),
    fat: Math.round(calories * 0.035),
  };
}

function addToFoodLog(item) {
  state.foodLog.push({
    ...item,
    entryId: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    loggedAt: new Date().toISOString(),
  });
  saveFoodLog();
  renderFoodLog();
  showToast(`${item.name} added to Food Log!`);
}

function removeFromFoodLog(entryId) {
  state.foodLog = state.foodLog.filter((item) => item.entryId !== entryId);
  saveFoodLog();
  renderFoodLog();
}

function clearFoodLog() {
  state.foodLog = [];
  saveFoodLog();
  renderFoodLog();
}

function todayItems() {
  const today = new Date().toDateString();
  return state.foodLog.filter((item) => new Date(item.loggedAt).toDateString() === today);
}

function sumNutrition(items) {
  return items.reduce((totals, item) => {
    totals.calories += Number(item.calories) || 0;
    totals.protein += Number(item.protein) || 0;
    totals.carbs += Number(item.carbs) || 0;
    totals.fat += Number(item.fat) || 0;
    return totals;
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
}

function updateProgressBars(items) {
  const totals = sumNutrition(items);
  const targets = [
    { total: totals.calories, target: 2000, unit: "kcal" },
    { total: totals.protein, target: 50, unit: "g" },
    { total: totals.carbs, target: 250, unit: "g" },
    { total: totals.fat, target: 65, unit: "g" },
  ];
  const containers = dom.todaySection?.querySelectorAll(".rounded-xl.p-4") || [];
  targets.forEach((value, index) => {
    const container = containers[index];
    if (!container) return;
    const text = container.querySelector(".text-sm.text-gray-500");
    const bar = container.querySelector(".bg-gray-200 > div");
    if (text) text.textContent = `${Math.round(value.total)} / ${value.target} ${value.unit}`;
    if (bar) bar.style.width = `${Math.min(100, (value.total / value.target) * 100)}%`;
  });
}

function updateWeeklyChart() {
  if (!dom.weeklyChartEl || typeof Plotly === "undefined") return;
  const labels = [];
  const values = [];
  const today = new Date();
  for (let offset = 6; offset >= 0; offset--) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    labels.push(date.toLocaleDateString("en-US", { weekday: "short" }));
    const total = state.foodLog
      .filter((item) => new Date(item.loggedAt).toDateString() === date.toDateString())
      .reduce((sum, item) => sum + (Number(item.calories) || 0), 0);
    values.push(Math.round(total));
  }
  Plotly.newPlot(dom.weeklyChartEl, [{
    x: labels,
    y: values,
    type: "bar",
    marker: { color: values.map((value) => value > 0 ? "#10b981" : "#e5e7eb") },
    hovertemplate: "%{y} kcal<extra></extra>",
  }], {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    margin: { t: 10, b: 30, l: 40, r: 10 },
    xaxis: { showgrid: false, zeroline: false },
    yaxis: { showgrid: true, gridcolor: "#f3f4f6", zeroline: false },
    showlegend: false,
    height: 220,
  }, { responsive: true, displayModeBar: false });
}

function renderFoodLog() {
  const items = todayItems();
  if (dom.foodlogDate) {
    dom.foodlogDate.textContent = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
  }
  const countEl = dom.todaySection?.querySelector("h4");
  if (countEl) countEl.textContent = `Logged Items (${items.length})`;
  if (dom.clearFoodlogBtn) dom.clearFoodlogBtn.style.display = items.length ? "inline-flex" : "none";

  if (!dom.loggedItemsList) return;
  if (items.length === 0) {
    dom.loggedItemsList.innerHTML = `
      <div class="text-center py-8 text-gray-500">
        <i class="fa-solid fa-utensils text-4xl mb-3 text-gray-300"></i>
        <p class="font-medium">No meals logged today</p>
        <p class="text-sm">Add meals from the Meals page or scan products</p>
      </div>
    `;
  } else {
    dom.loggedItemsList.innerHTML = items.map((item) => `
      <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
        <img src="${sanitize(item.image) || "https://via.placeholder.com/60x60?text=No+Image"}" alt="${sanitize(item.name)}" class="w-14 h-14 object-cover rounded-lg shrink-0" onerror="this.src='https://via.placeholder.com/60x60?text=No+Image'" />
        <div class="flex-1 min-w-0">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="font-semibold text-gray-900 text-sm truncate">${sanitize(item.name)}</p>
              <p class="text-xs text-gray-500">${sanitize(item.category || item.brand || item.type || "")} · ${new Date(item.loggedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium">${Math.round(Number(item.calories) || 0)} kcal</span>
              <button class="remove-log-item text-gray-400 hover:text-red-500 transition-colors p-1" data-entry-id="${sanitize(item.entryId)}" title="Remove">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
          </div>
          <div class="flex gap-3 mt-1 text-xs text-gray-500">
            <span>P: ${Math.round(Number(item.protein) || 0)}g</span>
            <span>C: ${Math.round(Number(item.carbs) || 0)}g</span>
            <span>F: ${Math.round(Number(item.fat) || 0)}g</span>
          </div>
        </div>
      </div>
    `).join("");
  }

  updateProgressBars(items);
  updateWeeklyChart();
}

function showToast(message) {
  if (window.Swal) {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: message,
      showConfirmButton: false,
      timer: 1600,
    });
    return;
  }
  console.info(message);
}

function bindEvents() {
  dom.headerMenuBtn?.addEventListener("click", openSidebar);
  dom.sidebarCloseBtn?.addEventListener("click", closeSidebar);
  dom.sidebarOverlay?.addEventListener("click", closeSidebar);

  dom.recipeNav?.addEventListener("click", (event) => {
    event.preventDefault();
    showSection("recipes");
    closeSidebar();
  });
  dom.scannerNav?.addEventListener("click", (event) => {
    event.preventDefault();
    showSection("products");
    closeSidebar();
  });
  dom.foodlogNav?.addEventListener("click", (event) => {
    event.preventDefault();
    showSection("foodLog");
    closeSidebar();
  });

  dom.categoriesGrid?.addEventListener("click", (event) => {
    const card = event.target.closest(".category-card");
    if (!card) return;
    dom.categoriesGrid.querySelectorAll(".category-card").forEach((item) => item.classList.remove("ring-2", "ring-emerald-500"));
    card.classList.add("ring-2", "ring-emerald-500");
    loadMealsByCategory(card.dataset.category);
  });

  dom.recipeFilters?.addEventListener("click", async (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    dom.recipeFilters.querySelectorAll("button").forEach((item) => {
      item.classList.remove("bg-emerald-600", "text-white");
      item.classList.add("bg-gray-100", "text-gray-700");
    });
    button.classList.add("bg-emerald-600", "text-white");
    button.classList.remove("bg-gray-100", "text-gray-700");
    const label = button.textContent.trim().toLowerCase();
    if (label === "all recipes") {
      await loadInitialMeals();
    } else {
      await loadMealsByCategory(label === "egyptain" ? "Egyptian" : button.textContent.trim());
    }
  });

  dom.searchInput?.addEventListener("input", (event) => {
    searchRecipes(event.target.value.trim());
  });

  dom.recipesGrid?.addEventListener("click", (event) => {
    const card = event.target.closest(".recipe-card");
    if (!card?.dataset.mealId) return;
    showMealDetailsById(card.dataset.mealId);
  });

  dom.mealDetailsContainer?.addEventListener("click", (event) => {
    const backButton = event.target.closest("#back-to-meals-btn");
    if (backButton) {
      showSection("recipes");
      return;
    }
    const logButton = event.target.closest("#log-meal-btn");
    if (!logButton || !state.selectedMeal) return;
    const nutrition = estimatedMealNutrition(state.selectedMeal);
    addToFoodLog({
      id: logButton.dataset.mealId,
      name: logButton.dataset.mealName || state.selectedMeal.strMeal || state.selectedMeal.name,
      image: logButton.dataset.mealImage || state.selectedMeal.strMealThumb || state.selectedMeal.thumbnail,
      category: logButton.dataset.mealCategory || state.selectedMeal.strCategory || state.selectedMeal.category || "Meal",
      type: "meal",
      ...nutrition,
    });
  });

  dom.searchProductBtn?.addEventListener("click", () => searchProductList(dom.productSearchInput?.value || ""));
  dom.productSearchInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") searchProductList(event.target.value);
  });
  dom.lookupBarcodeBtn?.addEventListener("click", () => lookupBarcode(dom.barcodeInput?.value || ""));
  dom.barcodeInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") lookupBarcode(event.target.value);
  });

  document.addEventListener("click", (event) => {
    const nutriButton = event.target.closest(".nutri-score-filter");
    if (nutriButton) {
      state.filters.nutriScore = nutriButton.dataset.grade || "";
      document.querySelectorAll(".nutri-score-filter").forEach((button) => button.classList.remove("ring-2", "ring-offset-2", "ring-gray-400"));
      nutriButton.classList.add("ring-2", "ring-offset-2", "ring-gray-400");
      renderProducts();
      return;
    }

    const categoryButton = event.target.closest(".product-category-btn");
    if (categoryButton) {
      document.querySelectorAll(".product-category-btn").forEach((button) => button.classList.remove("ring-2", "ring-emerald-500"));
      categoryButton.classList.add("ring-2", "ring-emerald-500");
      loadProductsByCategory(categoryButton.dataset.category || categoryButton.textContent.trim());
      return;
    }

    const quickLog = event.target.closest(".quick-log-btn");
    if (quickLog) {
      const index = Array.from(document.querySelectorAll(".quick-log-btn")).indexOf(quickLog);
      if (index === 0) showSection("recipes");
      if (index === 1) showSection("products");
      if (index === 2) {
        const name = prompt("Enter food name:");
        if (!name) return;
        const calories = Number(prompt("Calories:", "0")) || 0;
        addToFoodLog({ id: Date.now().toString(), name: name.trim(), image: "", category: "Custom", type: "custom", calories, protein: 0, carbs: 0, fat: 0 });
      }
    }
  });

  dom.productsGrid?.addEventListener("click", (event) => {
    const button = event.target.closest(".add-product-to-log");
    if (!button) return;
    addToFoodLog({
      id: button.dataset.barcode || Date.now().toString(),
      name: button.dataset.name || "Unknown Product",
      brand: button.dataset.brand || "",
      image: button.dataset.image || "",
      category: button.dataset.brand || "Product",
      type: "product",
      calories: Number(button.dataset.calories) || 0,
      protein: Number(button.dataset.protein) || 0,
      carbs: Number(button.dataset.carbs) || 0,
      fat: Number(button.dataset.fat) || 0,
    });
    button.innerHTML = `<i class="fa-solid fa-check mr-1"></i> Added`;
    setTimeout(() => {
      button.innerHTML = `<i class="fa-solid fa-plus mr-1"></i> Add to Food Log`;
    }, 1200);
  });

  dom.loggedItemsList?.addEventListener("click", (event) => {
    const button = event.target.closest(".remove-log-item");
    if (button) removeFromFoodLog(button.dataset.entryId);
  });

  dom.clearFoodlogBtn?.addEventListener("click", () => {
    if (confirm("Clear all logged items?")) clearFoodLog();
  });

  dom.gridViewBtn?.addEventListener("click", () => {
    dom.recipesGrid?.classList.remove("grid-cols-1");
    dom.recipesGrid?.classList.add("grid-cols-4");
    dom.gridViewBtn.classList.add("bg-white", "shadow-sm");
    dom.listViewBtn?.classList.remove("bg-white", "shadow-sm");
  });

  dom.listViewBtn?.addEventListener("click", () => {
    dom.recipesGrid?.classList.remove("grid-cols-4");
    dom.recipesGrid?.classList.add("grid-cols-1");
    dom.listViewBtn.classList.add("bg-white", "shadow-sm");
    dom.gridViewBtn?.classList.remove("bg-white", "shadow-sm");
  });
}

async function init() {
  bindEvents();
  loadFoodLog();
  showSection("recipes");
  await withLoading(async () => {
    const [categories, meals] = await Promise.all([
      state.cache.categories || getCategories(),
      getRandomMeals(),
    ]);
    state.cache.categories = categories || [];
    state.categories = state.cache.categories;
    state.recipes = meals || [];
    state.cache.meals.set("random", state.recipes);
    renderCategories(state.categories);
    renderMeals(state.recipes);
    renderFoodLog();
  }).catch((error) => {
    console.error("App initialization failed:", error);
    renderMeals([]);
    renderFoodLog();
  });
}

init();
