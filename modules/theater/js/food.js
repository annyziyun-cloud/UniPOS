// modules/theater/js/food.js
document.addEventListener('DOMContentLoaded', () => {
  const moneyEl = document.getElementById('hud-money');
  const btnBack = document.getElementById('btn-back');
  const shelfItems = Array.from(document.querySelectorAll('.shelf-item'));

  // 今日可供應餐點預覽
  const previewListEl = document.getElementById('menu-preview-list');
  const containerAlertEl = document.getElementById('container-alert');

  // 購買確認彈窗
  const buyModal = document.getElementById('buy-modal');
  const modalNameEl = document.getElementById('modal-item-name');
  const modalSpecEl = document.getElementById('modal-item-spec');
  const modalStockEl = document.getElementById('modal-item-stock');
  const modalWarningEl = document.getElementById('modal-warning');
  const btnCancelBuy = document.getElementById('btn-cancel-buy');
  const btnConfirmBuy = document.getElementById('btn-confirm-buy');

  const MAX_STOCK = TheaterStore.CONFIG.maxInventory || 200;
  let selectedSupplyId = null;

  // ================================
  // 1. 渲染金幣、架上庫存標籤與可供應餐點
  // ================================
  function renderAll() {
    const state = TheaterStore.getState();
    moneyEl.textContent = `${state.money} G`;

    // 更新 9 樣原物料的庫存標籤
    TheaterStore.SUPPLIES.forEach((sup) => {
      const tagEl = document.querySelector(`[data-stock-for="${sup.id}"]`);
      if (!tagEl) return;

      const qty = state.inventory[sup.id] || 0;
      tagEl.textContent = `${qty} / ${MAX_STOCK}`;
      tagEl.classList.toggle('is-low', qty < sup.recommendMin);
      tagEl.classList.toggle('is-full', qty >= MAX_STOCK);
    });

    renderMenuPreview(state);
  }

  function renderMenuPreview(state) {
    previewListEl.innerHTML = '';

    TheaterStore.MENU_ITEMS.forEach((menu) => {
      const ready = TheaterStore.canMakeMenuItem(menu.id, 1, state);
      const li = document.createElement('li');
      li.innerHTML = `
        <span>${menu.name}</span>
        <span class="preview-status ${ready ? 'is-ready' : 'is-missing'}">
          ${ready ? '可供應' : '缺料'}
        </span>
      `;
      previewListEl.appendChild(li);
    });

    // 特別檢查容器（爆米花紙桶、紙杯）是否為 0
    const missingContainers = [];
    if ((state.inventory.bucket || 0) <= 0) missingContainers.push('紙桶');
    if ((state.inventory.cup || 0) <= 0) missingContainers.push('紙杯');

    if (missingContainers.length > 0) {
      containerAlertEl.hidden = false;
      containerAlertEl.textContent = `⚠ 尚未購入：${missingContainers.join('、')}`;
    } else {
      containerAlertEl.hidden = true;
      containerAlertEl.textContent = '';
    }
  }

  // ================================
  // 2. 開啟／關閉購買確認彈窗
  // ================================
  function openBuyModal(supplyId) {
    const item = TheaterStore.getSupplyById(supplyId);
    if (!item) return;

    selectedSupplyId = supplyId;
    const state = TheaterStore.getState();
    const currentQty = state.inventory[item.id] || 0;
    const isOverLimit = currentQty + item.packQty > MAX_STOCK;
    const isNoMoney = state.money < item.packCost;

    modalNameEl.textContent = item.name;
    modalSpecEl.textContent = `1 ${item.unit}（+${item.packQty} 份）／ 售價 ${item.packCost} G`;
    modalStockEl.textContent = `目前庫存：${currentQty} / ${MAX_STOCK} 份`;

    if (isOverLimit) {
      modalWarningEl.hidden = false;
      modalWarningEl.textContent = `無法購買：再購入 ${item.packQty} 份將超過庫存上限（${MAX_STOCK} 份）。`;
      btnConfirmBuy.disabled = true;
    } else if (isNoMoney) {
      modalWarningEl.hidden = false;
      modalWarningEl.textContent = `金幣不足！需要 ${item.packCost} G（目前持有 ${state.money} G）。`;
      btnConfirmBuy.disabled = true;
    } else {
      modalWarningEl.hidden = true;
      modalWarningEl.textContent = '';
      btnConfirmBuy.disabled = false;
    }

    buyModal.classList.add('is-open');
    buyModal.setAttribute('aria-hidden', 'false');
  }

  function closeBuyModal() {
    buyModal.classList.remove('is-open');
    buyModal.setAttribute('aria-hidden', 'true');
    selectedSupplyId = null;
  }

  // ================================
  // 3. 事件綁定
  // ================================
  shelfItems.forEach((btn) => {
    btn.addEventListener('click', () => {
      openBuyModal(btn.dataset.supply);
    });
  });

  btnCancelBuy.addEventListener('click', closeBuyModal);
  buyModal.addEventListener('click', (e) => {
    if (e.target === buyModal) closeBuyModal();
  });

  btnConfirmBuy.addEventListener('click', () => {
    if (!selectedSupplyId) return;
    const result = TheaterStore.buySupply(selectedSupplyId, 1);
    if (!result.ok) {
      alert(result.message);
      return;
    }
    renderAll();
    closeBuyModal();
  });

  btnBack.addEventListener('click', () => {
    if (window.UniTransition && typeof UniTransition.navigateTo === 'function') {
      UniTransition.navigateTo('./theater.html', { keepBgm: false });
    } else {
      window.location.href = './theater.html';
    }
  });

  renderAll();
});
