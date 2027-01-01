// modules/theater/js/theater.js
document.addEventListener('DOMContentLoaded', () => {
  const nameEl = document.getElementById('theater-name');
  const moneyEl = document.getElementById('hud-money');
  const gemsEl = document.getElementById('hud-gems');
  const openBtn = document.querySelector('.hotspot-board');

  const state = TheaterStore.getState();

  if (nameEl) nameEl.textContent = state.shopName;
  if (moneyEl) moneyEl.textContent = `${state.money} G`;
  if (gemsEl && window.UniStorage && typeof UniStorage.getGems === 'function') {
    gemsEl.textContent = String(UniStorage.getGems());
  }

  // 點擊開業門牌時檢查排片與庫存
  if (openBtn) {
    openBtn.addEventListener('click', (e) => {
      const check = TheaterStore.canOpenToday(state);
      if (!check.ok) {
        e.preventDefault();
        alert(check.reason);
        return;
      }

      if (check.warnings.length > 0) {
        const proceed = confirm(`${check.warnings.join('\n')}\n\n確定要直接開始營業嗎？`);
        if (!proceed) e.preventDefault();
      }
    });
  }
});
