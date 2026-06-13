// Eco Carbon Calc - Content Script

const PRESETS = {
  laptop: { name: "Laptop", co2: 280, icon: "💻", equivalents: { trees: 12.7, miles: 700 } },
  phone: { name: "Mobile Phone", co2: 80, icon: "📱", equivalents: { trees: 3.6, miles: 200 } },
  tab: { name: "Tablet", co2: 140, icon: "📟", equivalents: { trees: 6.4, miles: 350 } },
  shoes: { name: "Leather Shoes", co2: 18, icon: "👞", equivalents: { trees: 0.8, miles: 45 } },
  cable: { name: "Cable Wire", co2: 2.5, icon: "🔌", equivalents: { trees: 0.1, miles: 6 } }
};

const REGEX_MAP = [
  { regex: /\b(laptop|macbook|thinkpad|notebook|chromebook|latitude|zenbook|computer)\b/i, key: "laptop" },
  { regex: /\b(phone|iphone|pixel|galaxy|android|mobile|smartphone)\b/i, key: "phone" },
  { regex: /\b(tab|ipad|tablet|surface)\b/i, key: "tab" },
  { regex: /\b(leather shoe|shoe|sneaker|boot|footwear|leather shoes|loafers|oxfords)\b/i, key: "shoes" },
  { regex: /\b(cable|wire|charger|cord|usb|hdmi|lightning cable|ethernet)\b/i, key: "cable" }
];

let hoverTimeout = null;
let currentBadgeContainer = null;
let activeProductContainer = null;

// Helper to check if the Extension context is active
function isContextValid() {
  return typeof chrome !== 'undefined' && chrome.runtime && !!chrome.runtime.id;
}

// 1. Mouseover listener (identifies entering product container)
document.addEventListener('mouseover', (e) => {
  if (!isContextValid()) return;

  const target = e.target;
  if (!target || target === document || target === document.body || target === document.documentElement) return;
  
  // Ignore our custom overlay elements to prevent cycles
  if (target.id === '__eco-carbon-badge-container__' || 
      target.closest('#__eco-carbon-badge-container__') || 
      target.closest('.eco-badge-card')) {
    return;
  }

  const container = findProductContainer(target);
  if (!container) return;

  if (activeProductContainer === container) return;

  if (hoverTimeout) {
    clearTimeout(hoverTimeout);
  }

  hoverTimeout = setTimeout(() => {
    processHover(container);
  }, 150); // 150ms debounce before displaying badge
});

// 2. Mouseout listener (detects exiting container)
document.addEventListener('mouseout', (e) => {
  if (!activeProductContainer) return;

  let related = e.relatedTarget;
  while (related) {
    if (related === activeProductContainer) return;
    related = related.parentElement;
  }

  removeBadge();
});

// Remove badge on scroll or resize to prevent desyncs
window.addEventListener('scroll', removeBadge, { passive: true });
window.addEventListener('resize', removeBadge, { passive: true });

function removeBadge() {
  if (hoverTimeout) {
    clearTimeout(hoverTimeout);
  }
  document.removeEventListener('mousemove', onMouseMove);
  if (currentBadgeContainer) {
    currentBadgeContainer.remove();
    currentBadgeContainer = null;
    activeProductContainer = null;
  }
}

// 3. Process hover matches
function processHover(container) {
  if (!isContextValid()) return;

  activeProductContainer = container;
  const title = getProductTitle(container);
  if (!title) return;

  let matchedKey = null;
  for (const item of REGEX_MAP) {
    if (item.regex.test(title)) {
      matchedKey = item.key;
      break;
    }
  }

  if (matchedKey) {
    createHoverBadge(title, PRESETS[matchedKey]);
    document.addEventListener('mousemove', onMouseMove);
  } else {
    activeProductContainer = null;
  }
}

// Mousemove tracker to float the badge alongside the cursor
function onMouseMove(e) {
  if (!currentBadgeContainer) return;
  const offsetX = 16;
  const offsetY = 16;
  
  currentBadgeContainer.style.left = `${e.pageX + offsetX}px`;
  currentBadgeContainer.style.top = `${e.pageY + offsetY}px`;
}

// 4. 3-Layer Product Detection Logic
function findProductContainer(el) {
  // Layer 1: Schema.org Microdata
  const schemaMatch = el.closest('[itemtype*="schema.org/Product"], [itemscope][itemtype*="Product"]');
  if (schemaMatch) return schemaMatch;

  // Layer 2: Common selectors
  const commonSelectors = [
    '.s-result-item', '[data-asin]', '#dp', '#ppd', '#centerCol', '.dp-container',
    '.s-item', '.hl-item', '#mainContent',
    '.product-card', '.product-grid-item', '.product-single', '.product-main', 
    '.product-info', '.product-detail', '.product-block', '.product-item', 
    '.grid-view-item', '.shelf-item', '.card-product', '.thumbnail-container',
    '[class*="product-card"]', '[class*="product-item"]', '[class*="product-grid"]'
  ];
  for (const selector of commonSelectors) {
    const match = el.closest(selector);
    if (match) return match;
  }

  // Layer 3: Heuristic Fallback
  let current = el;
  for (let i = 0; i < 4; i++) {
    if (!current || current === document.body || current === document.documentElement) break;
    const hasImg = current.querySelector('img') !== null;
    const hasPrice = /\$|€|£|₹|\b(USD|EUR|GBP|INR|CAD|AUD)\b/i.test(current.textContent);
    const hasTitle = current.querySelector('h1, h2, h3, h4, h5, [class*="title"], [class*="name"], a[href*="/product/"]') !== null;
    
    if (hasImg && hasPrice && hasTitle) {
      return current;
    }
    current = current.parentElement;
  }
  
  return null;
}

function getProductTitle(container) {
  const microdataName = container.querySelector('[itemprop="name"]');
  if (microdataName && microdataName.textContent.trim()) {
    return microdataName.textContent.trim();
  }

  const titleSelectors = [
    '#productTitle', '.product-title', '.product-name', '.pdp-title',
    '.s-item__title', '.s-line-clamp-2', '.s-line-clamp-3',
    '.grid-view-item__title', '.product-card__title', '.product-item-meta__title',
    'h1', 'h2', 'h3', 'h4', 'h5', '.title', '.name'
  ];
  for (const selector of titleSelectors) {
    const titleEl = container.querySelector(selector);
    if (titleEl && titleEl.textContent.trim()) {
      return titleEl.textContent.trim();
    }
  }

  const links = container.querySelectorAll('a');
  for (const link of links) {
    const text = link.textContent.trim();
    if (text.length > 8 && text.length < 100) {
      return text;
    }
  }

  const containerText = container.textContent.replace(/\s+/g, ' ').trim();
  if (containerText.length > 50) {
    return containerText.substring(0, 50) + '...';
  }
  return containerText;
}

// 5. Floating Badge Injection
function createHoverBadge(title, preset) {
  if (!isContextValid()) return;

  const host = document.createElement('div');
  host.id = '__eco-carbon-badge-container__';
  host.style.position = 'absolute';
  host.style.zIndex = '2147483647';
  host.style.pointerEvents = 'none'; // Allow clicks/hovers to pass through the badge
  
  // Render outside viewport initially until mousemove updates positioning
  host.style.left = '-9999px';
  host.style.top = '-9999px';
  
  const shadow = host.attachShadow({ mode: 'open' });
  
  const styleLink = document.createElement('link');
  styleLink.rel = 'stylesheet';
  try {
    styleLink.href = chrome.runtime.getURL('content.css');
  } catch (err) {
    return;
  }
  shadow.appendChild(styleLink);
  
  const badgeCard = document.createElement('div');
  badgeCard.className = 'eco-badge-card';
  
  const shortTitle = title.length > 25 ? title.substring(0, 25) + '...' : title;
  
  badgeCard.innerHTML = `
    <div class="eco-badge-header">
      <span class="eco-badge-icon">${preset.icon}</span>
      <span class="eco-badge-title" title="${title}">${shortTitle}</span>
    </div>
    <div class="eco-badge-body">
      <div class="eco-badge-co2-wrapper">
        <span class="eco-badge-co2">${preset.co2}</span>
        <span class="eco-badge-unit">kg CO2e</span>
      </div>
      <div class="eco-badge-desc">Mfg Carbon Footprint</div>
    </div>
    <div class="eco-badge-equivs">
      <div class="eco-equiv-line">🌳 ${preset.equivalents.trees} tree-years absorption</div>
      <div class="eco-equiv-line">🚗 ${preset.equivalents.miles} miles driving equivalent</div>
    </div>
  `;
  
  shadow.appendChild(badgeCard);
  document.body.appendChild(host);
  currentBadgeContainer = host;
}
