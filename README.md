# 🌿 Eco Carbon Calc — Manufacturing CO₂ Reader

A Chrome extension that shows you the **carbon footprint of products while you shop online** — right next to your cursor, in real time.

> Built for PromptWars — a challenge by Google for Developers

---

## 💡 What it does

Hover over any product listing on Amazon, eBay, Shopify, or any shopping site — a floating card appears and follows your cursor showing:

- **kg CO₂e** emitted during manufacturing
- 🌳 How many tree-years it takes to absorb that carbon
- 🚗 Equivalent miles of driving

The readings aren't fixed — they **change based on the product name**. A MacBook Pro Max shows a higher footprint than a budget Chromebook. A leather handbag reads differently from a canvas tote.

---

## 🛍️ Supported Products

| Product | CO₂ Range |
|---|---|
| 💻 Laptops | 180 – 400 kg CO₂e |
| 📱 Mobile Phones | 60 – 130 kg CO₂e |
| 📟 Tablets | 90 – 190 kg CO₂e |
| 👟 Running Shoes | 9 – 22 kg CO₂e |
| 👞 Leather Shoes | 12 – 28 kg CO₂e |
| 👜 Bags (all types) | 8 – 65 kg CO₂e |

---

## 🧮 Custom Calculator

Click the extension icon for a full calculator — pick a material, adjust weight and energy usage, choose a regional electricity grid, and see a live breakdown.

---

## 🚀 Try it yourself

1. Download or clone this repo
2. Go to `chrome://extensions`
3. Enable **Developer Mode**
4. Click **Load unpacked** → select this folder

---

## 🔧 Built with

- Manifest V3 Chrome Extension
- Vanilla JavaScript — no frameworks, no dependencies
- Shadow DOM (so the badge never breaks any site's styles)
- CSS glassmorphism + cursor tracking
