// modules/theater/js/theater.js
document.addEventListener('DOMContentLoaded', () => {
  const hudGemsEl = document.getElementById('hud-gems');

  if (window.UniStorage && typeof UniStorage.getGems === 'function') {
    hudGemsEl.textContent = String(UniStorage.getGems());
  }
});
