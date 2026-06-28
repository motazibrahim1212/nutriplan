const BASE_URL = "https://www.themealdb.com/api/json/v1/1";

export async function getAllMeals() {
  const response = await fetch(`${BASE_URL}/search.php?s=`);
  const data = await response.json();
  return data.meals;
}

export async function searchMealByName(name) {
  const response = await fetch(`${BASE_URL}/search.php?s=${name}`);
  const data = await response.json();
  return data.meals;
}

export async function searchMealByLetter(letter) {
  const response = await fetch(`${BASE_URL}/search.php?f=${letter}`);
  const data = await response.json();
  return data.meals;
}

export async function getMealDetails(id) {
  const response = await fetch(`${BASE_URL}/lookup.php?i=${id}`);
  const data = await response.json();
  return data.meals[0];
}

export async function getCategories() {
  const response = await fetch(`${BASE_URL}/categories.php`);
  const data = await response.json();
  return data.categories;
}

export async function getMealsByCategory(category) {
  const response = await fetch(`${BASE_URL}/filter.php?c=${category}`);
  const data = await response.json();
  return data.meals;
}

export async function getAreas() {
  const response = await fetch(`${BASE_URL}/list.php?a=list`);
  const data = await response.json();
  return data.meals;
}

export async function getIngredients() {
  const response = await fetch(`${BASE_URL}/list.php?i=list`);
  const data = await response.json();
  return data.meals;
}

export async function getRandomMeals() {
  const response = await fetch(
    `https://nutriplan-api.vercel.app/api/meals/random?count=25`
  );
  const data = await response.json();
  return data.results;
}

// Just fetches and returns the meal — UI stuff stays in main.js
export async function showMealDetails(id) {
  const meal = await getMealDetails(id);
  return meal;
}
// ─── Product APIs ─────────────────────────────────────────────────────────────
 
export async function searchProducts(query, page = 1) {
  const response = await fetch(
    `${BASE_URL}/products/search?q=${encodeURIComponent(query)}&page=${page}&limit=24`
  );
  const data = await response.json();
  return data;  // { results, total, page }
}
 
export async function getProductByBarcode(barcode) {
  const response = await fetch(`${BASE_URL}/products/barcode/${barcode}`);
  const data = await response.json();
  return data;  // single product object
}
 
export async function getProductCategories() {
  const response = await fetch(`${BASE_URL}/products/categories`);
  const data = await response.json();
  return data.categories || [];
}
 
export async function getProductsByCategory(category, page = 1) {
  const response = await fetch(
    `${BASE_URL}/products/category/${encodeURIComponent(category)}?page=${page}&limit=24`
  );
  const data = await response.json();
  return data.results || [];}