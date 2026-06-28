const mealsSection = document.getElementById("meal-details");
const productsSection = document.getElementById("products-section");
const foodLogSection = document.getElementById("foodlog-section");

export function showSection(activeSection) {
  [mealsSection, productsSection, foodLogSection].forEach(section => {
    section.classList.add("d-none");
  });

  activeSection.classList.remove("d-none");
}

export {
  mealsSection,
  productsSection,
  foodLogSection
};
console.log(recibesbtn);
console.log(scannerbtn);
console.log(foodlogbtn);