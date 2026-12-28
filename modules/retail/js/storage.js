// modules/retail/js/storage.js
document.addEventListener('DOMContentLoaded', () => {
  const gridEl = document.getElementById('storage-grid');
  const moneyEl = document.getElementById('money-display');

  // 詳細視窗元件
  const detailModal = document.getElementById('detail-modal');
  const detailImg = document.getElementById('detail-img');
  const detailName = document.getElementById('detail-name');
  const detailDesc = document.getElementById('detail-desc');
  const detailCost = document.getElementById('detail-cost');
  const detailPriceInput = document.getElementById('detail-price-input');
  const detailStock = document.getElementById('detail-stock');
  const detailFeedback = document.getElementById('detail-feedback');
  const unlockedArea = document.getElementById('detail-unlocked-area');
  const lockedArea = document.getElementById('detail-locked-area');
  const lockMsg = document.getElementById('detail-lock-msg');

  const btnCloseDetail = document.getElementById('btn-close-detail');
  const btnPrevItem = document.getElementById('btn-prev-item');
  const btnNextItem = document.getElementById('btn-next-item');
  const btnSavePrice = document.getElementById('btn-save-price');
  const btnOpenRestock = document.getElementById('btn-open-restock');

  // 叫貨子視窗元件
  const restockModal = document.getElementById('restock-modal');
  const restockTitle = document.getElementById('restock-title');
  const restockInfo = document.getElementById('restock-info');
  const restockQtyEl = document.getElementById('restock-qty');
  const restockTotalCostEl = document.getElementById('restock-total-cost');
  const restockErrorEl = document.getElementById('restock-error');
  const btnQtyMinus = document.getElementById('btn-qty-minus');
  const btnQtyPlus = document.getElementById('btn-qty-plus');
  const btnRestockCancel = document.getElementById('btn-restock-cancel');
  const btnRestockConfirm = document.getElementById('btn-restock-confirm');

  let state = RetailStore.getState();
  let currentIndex = 0;
  let orderQty = 1;

  renderAll();

  function renderAll() {
    moneyEl.textContent = `${state.money} G`;
    renderGrid();
  }

  function renderGrid() {
    gridEl.innerHTML = '';

    RETAIL_ITEMS.forEach((item, index) => {
      const unlocked = RetailStore.isUnlocked(item, state);
      const record = state.inventory[item.id];
      const isGray = !unlocked || record.stock === 0;

      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'shelf-cell';
      if (item.span === 2) cell.classList.add('span-2');
      if (isGray) cell.classList.add('is-gray');
      if (unlocked && record.stock === 0) cell.classList.add('is-zero');

      cell.setAttribute('aria-label', item.name);
      cell.innerHTML = `
        <img src="${item.icon}" alt="${item.name}" class="shelf-item-img" />
        ${unlocked ? `<span class="stock-badge">${record.stock}</span>` : ''}
      `;

      cell.addEventListener('click', () => openDetail(index));
      gridEl.appendChild(cell);
    });
  }

  function openDetail(index) {
    currentIndex = index;
    updateDetailView();
    detailModal.classList.add('is-open');
    detailModal.setAttribute('aria-hidden', 'false');
  }

  function closeDetail() {
    detailModal.classList.remove('is-open');
    detailModal.setAttribute('aria-hidden', 'true');
  }

  function updateDetailView() {
    const item = RETAIL_ITEMS[currentIndex];
    const unlocked = RetailStore.isUnlocked(item, state);
    const record = state.inventory[item.id];

    detailImg.src = item.icon;
    detailImg.alt = item.name;
    detailImg.classList.toggle('is-gray', !unlocked || record.stock === 0);

    detailName.textContent = `[ ${item.name} ]`;
    detailDesc.textContent = item.desc;
    detailFeedback.textContent = '';
    detailFeedback.classList.remove('is-success');

    if (unlocked) {
      unlockedArea.hidden = false;
      lockedArea.hidden = true;
      detailCost.textContent = `${item.cost} G`;
      detailPriceInput.value = record.price;
      detailStock.textContent = record.stock;
      btnOpenRestock.disabled = record.stock >= RetailStore.MAX_STOCK;
    } else {
      unlockedArea.hidden = true;
      lockedArea.hidden = false;
      lockMsg.textContent = `尚未解鎖\n存款達到 ${item.unlockAt} G 後自動解鎖`;
    }
  }

  // 左右切換上下樣商品
  btnPrevItem.addEventListener('click', () => {
    currentIndex = (currentIndex - 1 + RETAIL_ITEMS.length) % RETAIL_ITEMS.length;
    updateDetailView();
  });

  btnNextItem.addEventListener('click', () => {
    currentIndex = (currentIndex + 1) % RETAIL_ITEMS.length;
    updateDetailView();
  });

  btnCloseDetail.addEventListener('click', closeDetail);
  detailModal.addEventListener('click', (e) => {
    if (e.target === detailModal) closeDetail();
  });

  // 更改售價（防呆驗證）
  btnSavePrice.addEventListener('click', () => {
    const item = RETAIL_ITEMS[currentIndex];
    const newPrice = Math.floor(Number(detailPriceInput.value));

    detailFeedback.classList.remove('is-success');

    if (isNaN(newPrice) || newPrice < item.cost) {
      detailFeedback.textContent = '這樣好像會賠錢。';
      detailPriceInput.value = state.inventory[item.id].price;
      return;
    }

    if (newPrice > item.suggestedPrice) {
      detailFeedback.textContent = '價格太高了! 可能會賣不出去。';
      detailPriceInput.value = state.inventory[item.id].price;
      return;
    }

    state.inventory[item.id].price = newPrice;
    RetailStore.saveState(state);

    detailFeedback.classList.add('is-success');
    detailFeedback.textContent = `售價已更新為 ${newPrice} G！`;
  });

  // 開啟叫貨數量小視窗
  btnOpenRestock.addEventListener('click', () => {
    const item = RETAIL_ITEMS[currentIndex];
    const record = state.inventory[item.id];
    const maxCanOrder = RetailStore.MAX_STOCK - record.stock;

    if (maxCanOrder <= 0) return;

    orderQty = 1;
    restockTitle.textContent = `叫貨：${item.name}`;
    restockInfo.textContent = `單價 ${item.cost} G｜目前庫存 ${record.stock} / ${RetailStore.MAX_STOCK}`;
    restockErrorEl.textContent = '';
    updateRestockSummary();

    restockModal.classList.add('is-open');
    restockModal.setAttribute('aria-hidden', 'false');
  });

  function updateRestockSummary() {
    const item = RETAIL_ITEMS[currentIndex];
    restockQtyEl.textContent = orderQty;
    restockTotalCostEl.textContent = `${orderQty * item.cost} G`;
  }

  btnQtyMinus.addEventListener('click', () => {
    if (orderQty > 1) {
      orderQty -= 1;
      restockErrorEl.textContent = '';
      updateRestockSummary();
    }
  });

  btnQtyPlus.addEventListener('click', () => {
    const item = RETAIL_ITEMS[currentIndex];
    const maxCanOrder = RetailStore.MAX_STOCK - state.inventory[item.id].stock;
    if (orderQty < maxCanOrder) {
      orderQty += 1;
      restockErrorEl.textContent = '';
      updateRestockSummary();
    }
  });

  function closeRestock() {
    restockModal.classList.remove('is-open');
    restockModal.setAttribute('aria-hidden', 'true');
  }

  btnRestockCancel.addEventListener('click', closeRestock);
  restockModal.addEventListener('click', (e) => {
    if (e.target === restockModal) closeRestock();
  });

  // 確認叫貨（金額足夠才扣款並儲存）
  btnRestockConfirm.addEventListener('click', () => {
    const item = RETAIL_ITEMS[currentIndex];
    const totalCost = orderQty * item.cost;

    if (state.money < totalCost) {
      restockErrorEl.textContent = `存款不足！目前只有 ${state.money} G。`;
      return;
    }

    state.money -= totalCost;
    state.inventory[item.id].stock += orderQty;
    RetailStore.saveState(state);

    closeRestock();
    renderAll();
    updateDetailView();

    detailFeedback.classList.add('is-success');
    detailFeedback.textContent = `已叫貨 ${orderQty} 個，花費 ${totalCost} G！`;
  });
});
