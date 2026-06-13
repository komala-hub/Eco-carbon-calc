// Eco Carbon Calc - Background Script (Deep Tech Cosmic Edition)

// Minimal background service worker to monitor installation logs
chrome.runtime.onInstalled.addListener(() => {
  console.log("Eco Carbon Calc: Manufacturing CO2 Reader successfully installed.");
});
