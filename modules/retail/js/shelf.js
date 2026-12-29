// modules/retail/js/shelf.js
document.addEventListener('DOMContentLoaded', () => {
  const TOTAL_SLOTS = 12; // 3 排 × 4 格
  const COLS = 4;
  const OCCUPIED_TOKEN = '__OCCUPIED__';

  const gridEl = document.getElementById('shelf-grid');
  const countEl = document.getElementById('shelf-count-display');

  // 選擇視窗元件
  const pickerModal = document.getElementById('picker-modal');
  const pickerList = document.getElementById('picker-list');
  const btnClosePicker = document.getElementById('btn-close-picker');
  const btnRemoveItem = document.getElementById('btn-remove-item');

  let state = RetailStore.getState();
  let activeSlotIndex = null;

  // 確保 shelf 陣列固定為 12 格
  function normalizeShelf() {
    if (!Array.isArray(state.shelf) || state.shelf.length !== TOTAL_SLOTS) {
      const next = Array(TOTAL_SLOTS).fill(null);
      if (Array.isArray(state.shelf)) {
        state.shelf.slice(0, TOTAL_SLOTS).forEach((val, idx) => {
          next[idx] = val || null;
        });
      }
      state.shelf = next;
      RetailStore.saveState(state);
    }
  }

  // 依商品類型決定擺放規則：小物件一格兩個、帽子一格一個、掃把兩格一個
  function getDisplayRule(itemId) {
    if (itemId === 'broom') return { count: 1, span: 2, mode: 'is-wide' };
    if (itemId === 'hat1' || itemId === 'hat2') return { count: 1, span: 1, mode: 'is-single' };
    return { count: 2, span: 1, mode: 'is-pair' };
  }

  function getItemById(id) {
    return RETAIL_ITEMS.find((it) => it.id === id) || null;
  }

  function renderShelf() {
    gridEl.innerHTML = '';

    let activeCount = 0;

    for (let i = 0; i < TOTAL_SLOTS; i++) {
      const cellVal = state.shelf[i];

      // 被左側飛行帚佔用的第二格直接跳過渲染
      if (cellVal === OCCUPIED_TOKEN) continue;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shelf-slot';

      if (cellVal) {
        const item = getItemById(cellVal);
        const record = state.inventory[cellVal];
        const rule = getDisplayRule(cellVal);

        if (item && record) {
          activeCount += 1;
          if (rule.span === 2) btn.classList.add('span-2');
          if (record.stock <= 0) btn.classList.add('is-sold-out');

          const imgsHtml = Array(rule.count)
            .fill(`<img src="${item.icon}" alt="${item.name}" class="slot-img" />`)
            .join('');

          btn.setAttribute('aria-label', `${item.name}，售價 ${record.price} G`);
          btn.innerHTML = `
            <div class="slot-price">${record.price} G</div>
            <div class="slot-items ${rule.mode}">
              ${imgsHtml}
              ${record.stock <= 0 ? '<span class="sold-out-tag">已售完</span>' : ''}
            </div>
          `;
        }
      } else {
        btn.setAttribute('aria-label', '空上架格位，點擊新增商品');
        btn.innerHTML = `
          <div class="slot-price"></div>
          <div class="slot-items">
            <span class="slot-empty-hint">＋</span>
          </div>
        `;
      }

      btn.addEventListener('click', () => openPicker(i));
      gridEl.appendChild(btn);
    }

    countEl.textContent = `${activeCount} 樣`;
  }

  function openPicker(slotIndex) {
    activeSlotIndex = slotIndex;
    const currentId = state.shelf[slotIndex];

    btnRemoveItem.hidden = !currentId;
    renderPickerList(slotIndex, currentId);

    pickerModal.classList.add('is-open');
    pickerModal.setAttribute('aria-hidden', 'false');
  }

  function closePicker() {
    pickerModal.classList.remove('is-open');
    pickerModal.setAttribute('aria-hidden', 'true');
    activeSlotIndex = null;
  }

  function canPlaceWideAt(slotIndex, currentId) {
    // 最右欄（第 4 格）無法放跨兩格的掃把
    if (slotIndex % COLS === COLS - 1) return false;
    const rightVal = state.shelf[slotIndex + 1];
    // 右格必須是空的，或是原本就是這支掃把佔用的
    return rightVal === null || (currentId === 'broom' && rightVal === OCCUPIED_TOKEN);
  }

  function renderPickerList(slotIndex, currentId) {
    pickerList.innerHTML = '';

    const unlockedItems = RETAIL_ITEMS.filter((item) => RetailStore.isUnlocked(item, state));

    unlockedItems.forEach((item) => {
      const record = state.inventory[item.id];
      const rule = getDisplayRule(item.id);
      const isAlreadyShelved = state.shelf.includes(item.id) && item.id !== currentId;
      const lacksWideSpace = rule.span === 2 && !canPlaceWideAt(slotIndex, currentId);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'picker-item';
      card.disabled = isAlreadyShelved || lacksWideSpace;

      let badgeHtml = '';
      if (item.id === currentId) {
        badgeHtml = '<span class="picker-item-badge">目前格位</span>';
      } else if (isAlreadyShelved) {
        badgeHtml = '<span class="picker-item-badge">已上架</span>';
      } else if (lacksWideSpace) {
        badgeHtml = '<span class="picker-item-badge is-warn">需相鄰兩格</span>';
      }

      card.innerHTML = `
        ${badgeHtml}
        <img src="${item.icon}" alt="${item.name}" class="picker-item-img" />
        <div class="picker-item-name">${item.name}</div>
        <div class="picker-item-meta">${record.price} G｜庫存 ${record.stock}</div>
      `;

      card.addEventListener('click', () => placeItem(slotIndex, item.id));
      pickerList.appendChild(card);
    });
  }

  function clearSlot(slotIndex) {
    const oldId = state.shelf[slotIndex];
    if (!oldId) return;

    const oldRule = getDisplayRule(oldId);
    state.shelf[slotIndex] = null;
    if (oldRule.span === 2 && state.shelf[slotIndex + 1] === OCCUPIED_TOKEN) {
      state.shelf[slotIndex + 1] = null;
    }
  }

  function placeItem(slotIndex, itemId) {
    clearSlot(slotIndex);

    const rule = getDisplayRule(itemId);
    state.shelf[slotIndex] = itemId;
    if (rule.span === 2) {
      state.shelf[slotIndex + 1] = OCCUPIED_TOKEN;
    }

    RetailStore.saveState(state);
    closePicker();
    renderShelf();
  }

  btnRemoveItem.addEventListener('click', () => {
    if (activeSlotIndex === null) return;
    clearSlot(activeSlotIndex);
    RetailStore.saveState(state);
    closePicker();
    renderShelf();
  });

  btnClosePicker.addEventListener('click', closePicker);
  pickerModal.addEventListener('click', (e) => {
    if (e.target === pickerModal) closePicker();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pickerModal.classList.contains('is-open')) {
      closePicker();
    }
  });

  normalizeShelf();
  renderShelf();
});
