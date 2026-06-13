// Eco Carbon Calc - Popup Scripts (Deep Tech Cosmic Edition)

// Constants & Emission Factors
const EMISSION_FACTORS = {
  materials: {
    silicon: 20.0,
    aluminum: 12.0,
    plastics: 3.0,
    steel: 2.0,
    glass: 1.0,
    cotton: 8.0, // Leather / Cotton
    paper: 0.9
  },
  grids: {
    coal: 0.95,
    gas: 0.45,
    global: 0.48,
    renewable: 0.05
  }
};

const PRESETS = {
  phone: {
    name: "Mobile Phone",
    weight: 0.2,
    material: "silicon",
    energy: 65,
    grid: "global"
  },
  laptop: {
    name: "Laptop",
    weight: 2.2,
    material: "aluminum",
    energy: 250,
    grid: "global"
  },
  tab: {
    name: "Tablet",
    weight: 0.5,
    material: "silicon",
    energy: 110,
    grid: "global"
  },
  shoes: {
    name: "Leather Shoes",
    weight: 0.9,
    material: "cotton", // Leather
    energy: 12,
    grid: "global"
  },
  cable: {
    name: "Cable Wire",
    weight: 0.1,
    material: "plastics",
    energy: 2,
    grid: "global"
  }
};

// DOM Elements
const presetCards = document.querySelectorAll(".preset-card");

const productNameInput = document.getElementById("product-name");
const productWeightSlider = document.getElementById("product-weight");
const weightValDisplay = document.getElementById("weight-val");
const materialTypeSelect = document.getElementById("material-type");
const manufacturingEnergySlider = document.getElementById("manufacturing-energy");
const energyValDisplay = document.getElementById("energy-val");
const gridMixSelect = document.getElementById("grid-mix");

const co2TotalDisplay = document.getElementById("co2-total");
const chartMatSegment = document.getElementById("chart-segment-material");
const chartNrgSegment = document.getElementById("chart-segment-energy");

const eqTreesDisplay = document.getElementById("eq-trees");
const eqMilesDisplay = document.getElementById("eq-miles");
const eqChargesDisplay = document.getElementById("eq-charges");

// Widescreen DOM Elements
const btnWidescreen = document.getElementById("widescreenBtn");

// Application State
let activePreset = null;
let currentCalculation = {
  name: "Custom Item",
  category: "Custom",
  co2: 0,
  materialCo2: 0,
  energyCo2: 0
};

// SVG Circumference = 2 * pi * r (r=40) => ~251.2
const SVG_CIRCUMFERENCE = 251.2;

// Event Listeners on Load
document.addEventListener("DOMContentLoaded", () => {
  setupSliders();
  setupPresets();
  setupCalculationListeners();
  setupWidescreenView();
  calculateCO2();
});

// 2. Custom Input Slider Syncs
function setupSliders() {
  productWeightSlider.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    weightValDisplay.textContent = val.toFixed(1) + " kg";
    clearPresetSelection();
  });

  manufacturingEnergySlider.addEventListener("input", (e) => {
    const val = parseInt(e.target.value);
    energyValDisplay.textContent = val + " kWh";
    clearPresetSelection();
  });
}

// 3. Preset Clicks Handlers
function setupPresets() {
  presetCards.forEach(card => {
    card.addEventListener("click", () => {
      const presetKey = card.getAttribute("data-preset");
      const preset = PRESETS[presetKey];
      if (!preset) return;

      // Highlight card
      presetCards.forEach(c => c.classList.remove("active"));
      card.classList.add("active");
      activePreset = presetKey;

      // Populate Inputs
      productNameInput.value = preset.name;
      productWeightSlider.value = preset.weight;
      weightValDisplay.textContent = preset.weight.toFixed(1) + " kg";
      materialTypeSelect.value = preset.material;
      manufacturingEnergySlider.value = preset.energy;
      energyValDisplay.textContent = preset.energy + " kWh";
      gridMixSelect.value = preset.grid;

      calculateCO2(preset.name);
    });
  });
}

function clearPresetSelection() {
  presetCards.forEach(c => c.classList.remove("active"));
  activePreset = null;
}

// 4. Trigger calculations on Form Field edits
function setupCalculationListeners() {
  productNameInput.addEventListener("input", () => {
    currentCalculation.name = productNameInput.value.trim() || "Custom Item";
  });
  
  materialTypeSelect.addEventListener("change", () => {
    clearPresetSelection();
    calculateCO2();
  });
  
  gridMixSelect.addEventListener("change", () => {
    clearPresetSelection();
    calculateCO2();
  });

  productWeightSlider.addEventListener("change", () => calculateCO2());
  manufacturingEnergySlider.addEventListener("change", () => calculateCO2());
}

// 5. Widescreen Mode Handler
function setupWidescreenView() {
  // Check if we are running in full tab view
  const isTab = !chrome.extension.getViews({ type: "popup" }).includes(window);
  if (isTab) {
    const widescreenBtn = document.getElementById("widescreenBtn");
    if (widescreenBtn) {
      widescreenBtn.style.display = "none";
    }
    // Center the fixed width layout on screen
    document.body.style.margin = "40px auto";
    document.body.style.borderRadius = "16px";
    document.body.style.boxShadow = "0 20px 50px rgba(0, 0, 0, 0.8), 0 0 25px rgba(0, 245, 212, 0.15)";
    document.body.style.border = "1px solid rgba(0, 245, 212, 0.15)";
  }

  // Widescreen button click listener
  document.getElementById('widescreenBtn')?.addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('popup.html') });
  });
}

// 6. Calculator Logic
function calculateCO2(presetCategoryName = null) {
  const weight = parseFloat(productWeightSlider.value);
  const material = materialTypeSelect.value;
  const energy = parseFloat(manufacturingEnergySlider.value);
  const grid = gridMixSelect.value;

  const matFactor = EMISSION_FACTORS.materials[material] || 0;
  const gridFactor = EMISSION_FACTORS.grids[grid] || 0;

  const materialCo2 = weight * matFactor;
  const energyCo2 = energy * gridFactor;
  const totalCo2 = materialCo2 + energyCo2;

  currentCalculation.name = productNameInput.value.trim() || "Custom Item";
  currentCalculation.category = presetCategoryName || (activePreset ? PRESETS[activePreset].name : "Custom");
  currentCalculation.co2 = totalCo2;
  currentCalculation.materialCo2 = materialCo2;
  currentCalculation.energyCo2 = energyCo2;

  // Update Result text
  co2TotalDisplay.textContent = totalCo2.toFixed(1);

  // Update Equivalencies
  // 1 tree absorbs ~22kg CO2 per year
  const trees = totalCo2 / 22;
  eqTreesDisplay.textContent = trees.toFixed(2);

  // 1 mile driven in generic car = ~0.4 kg CO2
  const miles = totalCo2 / 0.4;
  eqMilesDisplay.textContent = miles.toFixed(1);

  // 1 smartphone charge = ~0.008 kg CO2
  const charges = Math.round(totalCo2 / 0.008);
  eqChargesDisplay.textContent = charges.toLocaleString();

  // Draw SVG segments
  updateChart(materialCo2, energyCo2, totalCo2);
}

// 7. SVG Donut Chart rendering
function updateChart(materialCo2, energyCo2, totalCo2) {
  if (totalCo2 === 0) {
    chartMatSegment.setAttribute("stroke-dasharray", `0 ${SVG_CIRCUMFERENCE}`);
    chartNrgSegment.setAttribute("stroke-dasharray", `0 ${SVG_CIRCUMFERENCE}`);
    return;
  }

  const matRatio = materialCo2 / totalCo2;
  const nrgRatio = energyCo2 / totalCo2;

  const matStrokeLength = matRatio * SVG_CIRCUMFERENCE;
  const nrgStrokeLength = nrgRatio * SVG_CIRCUMFERENCE;

  // Material segment starts at 0 offset
  chartMatSegment.setAttribute("stroke-dasharray", `${matStrokeLength} ${SVG_CIRCUMFERENCE}`);
  
  // Energy segment offset starts where material segment finishes
  chartNrgSegment.setAttribute("stroke-dasharray", `${nrgStrokeLength} ${SVG_CIRCUMFERENCE}`);
  chartNrgSegment.setAttribute("stroke-dashoffset", -matStrokeLength);
}
