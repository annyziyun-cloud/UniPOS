// modules/retail/js/shop.js
document.addEventListener('DOMContentLoaded', () => {
  applyI18n();

  const nameEl = document.getElementById('shop-name-display');
  const timeEl = document.getElementById('shop-time-display');

  // 讀取玩家自訂店名，尚未設定前預設顯示 XXX
  const saved = UniStorage.getModuleData('retail');
  nameEl.textContent = (saved && saved.shopName) ? saved.shopName : 'XXX';

  // 未開店前固定顯示 07:00
  timeEl.textContent = '07:00';
});
