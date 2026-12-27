// lobby.js
const MODULES = [
  { id: 'retail',    icon: '🛍️', path: './modules/retail/shop.html' },
  { id: 'ticketing', icon: '🎟️', path: './modules/ticketing/shop.html' },
  { id: 'booking',   icon: '📅', path: './modules/booking/shop.html' },
  { id: 'rental',    icon: '⏱️', path: './modules/rental/shop.html' },
  { id: 'pawn',      icon: '💎', path: './modules/pawn/shop.html' },
  { id: 'arcade',    icon: '🪙', path: './modules/arcade/shop.html' }
];

document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('module-grid');
  const modal = document.getElementById('confirm-modal');
  const confirmTitle = document.getElementById('confirm-title');
  const confirmMessage = document.getElementById('confirm-message');
  const btnYes = document.getElementById('btn-confirm-yes');
  const btnNo = document.getElementById('btn-confirm-no');

  let selectedModule = null;

  applyI18n();
  renderCards();

  function renderCards() {
    grid.innerHTML = '';

    MODULES.forEach((mod) => {
      const saved = UniStorage.getModuleData(mod.id);
      const isOpen = Boolean(saved && saved.shopName);
      const badgeText = isOpen
        ? `${saved.shopName} - ${t('statusOpen')}`
        : t('statusPreparing');

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'module-card';
      card.innerHTML = `
        <div class="card-top">
          <div class="card-icon">${mod.icon}</div>
          <span class="status-badge ${isOpen ? 'is-open' : 'is-prep'}">${badgeText}</span>
        </div>
        <div class="card-title">${t(`${mod.id}_name`)}</div>
        <div class="card-tags">${t(`${mod.id}_tags`)}</div>
      `;

      card.addEventListener('click', () => openConfirmModal(mod));
      grid.appendChild(card);
    });

    // 角落的「＋ 敬請期待」卡片
    const placeholder = document.createElement('div');
    placeholder.className = 'module-card is-placeholder';
    placeholder.innerHTML = `
      <div class="placeholder-title">${t('comingSoon')}</div>
      <div class="placeholder-desc">${t('comingSoonDesc')}</div>
    `;
    grid.appendChild(placeholder);
  }

  function openConfirmModal(mod) {
    selectedModule = mod;
    confirmTitle.textContent = t(`${mod.id}_name`);

    // 未來導入存檔紀錄後，可在此檢查 UniStorage.getModuleData(mod.id)
    // 若有紀錄，改顯示「目前已有紀錄，請問繼續遊戲還是覆蓋新開？」
    confirmMessage.textContent = t('confirmNewGameMsg');

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    selectedModule = null;
  }

  btnNo.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  btnYes.addEventListener('click', () => {
    if (!selectedModule) return;

    // 各模組頁面尚未建立前，先以提示確認流程正常；
    // 建立 modules/<id>/shop.html 後，改用下行跳轉即可：
    // window.location.href = selectedModule.path;
    alert(`即將開始【${t(`${selectedModule.id}_name`)}】（遊戲頁面尚未建立）`);
    closeModal();
  });
});
