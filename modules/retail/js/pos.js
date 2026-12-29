// modules/retail/js/pos.js
document.addEventListener('DOMContentLoaded', () => {
  // ================================
  // 常數設定
  // ================================
  const DAY_START_MIN = 7 * 60;      // 07:00
  const DAY_END_MIN = 22 * 60;       // 22:00（共 900 遊戲分鐘 = 現實 15 分鐘）
  const TOTAL_REAL_SEC = 15 * 60;    // 現實 15 分鐘（1 秒 = 1 遊戲分鐘）
  const OCCUPIED_TOKEN = '__OCCUPIED__';

  const CUSTOMERS = [
    { name: 'Clara', img: '../../assets/customer/Clara.png' },
    { name: 'Damon', img: '../../assets/customer/Damon.png' },
    { name: 'Elio', img: '../../assets/customer/Elio.png' },
    { name: 'Elysia', img: '../../assets/customer/Elysia.png' },
    { name: 'Harvey', img: '../../assets/customer/Harvey.png' },
    { name: 'Lyra', img: '../../assets/customer/Lyra.png' },
    { name: 'Morrigan', img: '../../assets/customer/Morrigan.png' },
    { name: 'Soren', img: '../../assets/customer/Soren.png' }
  ];

  const GREETINGS = [
    '你好～請問今天有開嗎？我想買些東西。',
    '嗨！路過聞到魔藥的香氣就進來看看了。',
    '早安～這些剛好是我今天需要的！',
    '午安，麻煩幫我結帳這些商品喔。',
    '哈囉！聽說這間雜貨舖的商品很齊全呢。'
  ];

  const MONEY_ICONS = {
    1: '../../assets/store/money/icon-1g.png',
    5: '../../assets/store/money/icon-5g.png',
    10: '../../assets/store/money/icon-10g.png',
    50: '../../assets/store/money/icon-50g.png',
    100: '../../assets/store/money/icon-100g.png'
  };

  // ================================
  // DOM 元件
  // ================================
  const shopNameEl = document.getElementById('pos-shop-name');
  const clockEl = document.getElementById('pos-clock');
  const btnBack = document.getElementById('btn-pos-back');
  const btnEarlyClose = document.getElementById('btn-early-close');

  const counterView = document.getElementById('counter-view');
  const customerImg = document.getElementById('customer-img');
  const speechBubble = document.getElementById('speech-bubble');
  const speechText = document.getElementById('speech-text');
  const speechHint = document.getElementById('speech-hint');
  const counterItemBtn = document.getElementById('counter-item-btn');
  const counterItemImg = document.getElementById('counter-item-img');
  const checkoutPanel = document.getElementById('checkout-panel');
  const checkoutList = document.getElementById('checkout-list');
  const checkoutTotalEl = document.getElementById('checkout-total');
  const scanErrorEl = document.getElementById('scan-error');
  const btnConfirmList = document.getElementById('btn-confirm-list');
  const waitingBadge = document.getElementById('waiting-badge');

  const registerView = document.getElementById('register-view');
  const notePaidEl = document.getElementById('note-paid');
  const noteDueEl = document.getElementById('note-due');
  const changeErrorEl = document.getElementById('change-error');
  const btnFinishCheckout = document.getElementById('btn-finish-checkout');
  const btnClearPlate = document.getElementById('btn-clear-plate');
  const plateBillsEl = document.getElementById('plate-bills');
  const plateCoinsEl = document.getElementById('plate-coins');

  const modalEl = document.getElementById('pos-modal');
  const modalTitleEl = document.getElementById('pos-modal-title');
  const modalMsgEl = document.getElementById('pos-modal-msg');
  const modalActionsEl = document.getElementById('pos-modal-actions');

  // ================================
  // 音效播放（紙鈔只播前 2 秒）
  // ================================
  function getSfxVolume() {
    const settings = UniStorage.getSettings ? UniStorage.getSettings() : null;
    if (settings && typeof settings.volume === 'number') {
      return Math.max(0, Math.min(1, settings.volume));
    }
    return 0.7;
  }

  function playSfx(path, maxDurationMs = 0) {
    const audio = new Audio(path);
    audio.volume = getSfxVolume();
    audio.currentTime = 0;
    audio.play().catch(() => {});

    if (maxDurationMs > 0) {
      setTimeout(() => {
        audio.pause();
        audio.currentTime = 0;
      }, maxDurationMs);
    }
  }

  // ================================
  // 遊戲狀態
  // ================================
  let state = RetailStore.getState();
  let isDayRunning = false;
  let elapsedSec = 0;
  let clockTimer = null;
  let nextCustomerTimer = null;

  let maxCustomersToday = 5;
  let servedCount = 0;
  let todayRevenue = 0;
  let customerQueue = [];

  // 當前客人狀態
  let currentCustomer = null;
  let pendingItems = [];     // 尚未刷的商品（逐一出現）
  let scannedItems = [];     // 已刷進清單的商品
  let currentTotal = 0;
  let customerPaid = 0;
  let changeDue = 0;
  let plateMoney = [];       // [{ uid, value, type }]
  let phase = 'idle';        // idle | greeting | scanning | change | farewell

  // ================================
  // 工具函式
  // ================================
  function getItemById(id) {
    return RETAIL_ITEMS.find((it) => it.id === id) || null;
  }

  function getAvailableShelvedItems() {
    if (!Array.isArray(state.shelf)) return [];
    const uniqueIds = [...new Set(state.shelf.filter((id) => id && id !== OCCUPIED_TOKEN))];
    return uniqueIds
      .map((id) => {
        const item = getItemById(id);
        const rec = state.inventory[id];
        if (!item || !rec || rec.stock <= 0) return null;
        return { item, stock: rec.stock, price: rec.price };
      })
      .filter(Boolean);
  }

  function formatClock(totalMin) {
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function showModal(title, message, buttons) {
    modalTitleEl.textContent = title;
    modalMsgEl.textContent = message;
    modalActionsEl.innerHTML = '';

    buttons.forEach((cfg) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn ${cfg.primary ? 'btn-primary' : 'btn-secondary'}`;
      btn.textContent = cfg.label;
      btn.addEventListener('click', () => {
        closeModal();
        if (cfg.onClick) cfg.onClick();
      });
      modalActionsEl.appendChild(btn);
    });

    modalEl.classList.add('is-open');
    modalEl.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    modalEl.classList.remove('is-open');
    modalEl.setAttribute('aria-hidden', 'true');
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // ================================
  // 初始化與開場檢查
  // ================================
  shopNameEl.textContent = state.shopName || 'XXX';
  clockEl.textContent = '07:00';

  const availableAtStart = getAvailableShelvedItems();
  if (availableAtStart.length < 3) {
    showModal(
      '無法開始營業',
      '好像商品種類有點少，記得先去進貨並上架商品唷！',
      [{
        label: '返回店鋪',
        primary: true,
        onClick: () => { window.location.href = './shop.html'; }
      }]
    );
  } else {
    showModal(
      '準備營業',
      '準備好迎接今天的客人了嗎？翻開招牌開始營業吧！',
      [
        {
          label: '先等等',
          primary: false,
          onClick: () => { window.location.href = './shop.html'; }
        },
        {
          label: '開始營業',
          primary: true,
          onClick: startBusinessDay
        }
      ]
    );
  }

  // ================================
  // 開始今日營業與時間推進
  // ================================
  function startBusinessDay() {
    isDayRunning = true;
    elapsedSec = 0;
    servedCount = 0;
    todayRevenue = 0;

    // 依上架商品數決定今日客人上限（3～8 位）
    const shelfCount = getAvailableShelvedItems().length;
    const minC = Math.min(8, Math.max(3, Math.floor(shelfCount * 0.6) + 1));
    const maxC = Math.min(8, Math.max(minC, shelfCount + 2));
    maxCustomersToday = Math.floor(Math.random() * (maxC - minC + 1)) + minC;

    customerQueue = shuffle(CUSTOMERS).slice(0, maxCustomersToday);

    clockTimer = setInterval(() => {
      if (!isDayRunning) return;
      elapsedSec += 1;
      const currentMin = Math.min(DAY_END_MIN, DAY_START_MIN + elapsedSec);
      clockEl.textContent = formatClock(currentMin);

      if (elapsedSec >= TOTAL_REAL_SEC) {
        endBusinessDay('打烊時間到囉！今日營業結束。');
      }
    }, 1000);

    // 開店 1.5 秒後第一位客人進門
    scheduleNextCustomer(1500);
  }

  function scheduleNextCustomer(customDelayMs = null) {
    if (!isDayRunning) return;

    const available = getAvailableShelvedItems();
    if (available.length === 0) {
      btnEarlyClose.hidden = false;
      waitingBadge.textContent = '架上商品已全部售完！可點擊右上角「提早結束」。';
      waitingBadge.hidden = false;
      return;
    }

    if (servedCount >= maxCustomersToday || customerQueue.length === 0) {
      waitingBadge.textContent = '今天的客人都招待完囉，等待打烊或點擊返回結束。';
      waitingBadge.hidden = false;
      btnEarlyClose.hidden = false;
      return;
    }

    waitingBadge.textContent = '正在等待下一位客人光臨…';
    waitingBadge.hidden = false;

    // 依剩餘時間與剩餘客人數動態計算間隔（結帳越快，越容易接滿所有客人）
    let delayMs = customDelayMs;
    if (delayMs === null) {
      const remainingSec = Math.max(10, TOTAL_REAL_SEC - elapsedSec);
      const remainingCustomers = customerQueue.length;
      const avgSec = remainingSec / (remainingCustomers + 0.5);
      const clampedSec = Math.max(4, Math.min(avgSec * 0.45, 35));
      delayMs = Math.floor(clampedSec * 1000);
    }

    nextCustomerTimer = setTimeout(() => {
      if (!isDayRunning) return;
      spawnCustomer();
    }, delayMs);
  }

  // ================================
  // 客人上門與訂單生成
  // ================================
  function spawnCustomer() {
    const available = getAvailableShelvedItems();
    if (available.length === 0) {
      btnEarlyClose.hidden = false;
      waitingBadge.textContent = '架上商品已全部售完！可點擊右上角「提早結束」。';
      waitingBadge.hidden = false;
      return;
    }

    waitingBadge.hidden = true;
    currentCustomer = customerQueue.shift();

    // 隨機挑選 1～4 件商品（不超過倉庫現有庫存）
    const desiredCount = Math.floor(Math.random() * 4) + 1;
    const tempStock = {};
    available.forEach((a) => { tempStock[a.item.id] = a.stock; });

    pendingItems = [];
    for (let i = 0; i < desiredCount; i++) {
      const candidates = available.filter((a) => tempStock[a.item.id] > 0);
      if (candidates.length === 0) break;
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      tempStock[pick.item.id] -= 1;
      pendingItems.push({
        id: pick.item.id,
        name: pick.item.name,
        icon: pick.item.icon,
        price: pick.price
      });
    }

    scannedItems = [];
    currentTotal = 0;
    scanErrorEl.textContent = '';

    // 顯示客人上半身與右側打招呼氣泡（此時不顯示購買清單）
    customerImg.src = currentCustomer.img;
    customerImg.alt = currentCustomer.name;
    customerImg.hidden = false;

    checkoutPanel.hidden = true;
    counterItemBtn.hidden = true;

    phase = 'greeting';
    speechText.textContent = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
    speechHint.hidden = false;
    speechBubble.hidden = false;
  }

  // 點擊氣泡對話框：打招呼 → 進入掃碼結帳；謝謝光臨 → 送走客人
  speechBubble.addEventListener('click', () => {
    if (phase === 'greeting') {
      speechBubble.hidden = true;
      enterScanningPhase();
    } else if (phase === 'farewell') {
      finishCustomerVisit();
    }
  });

  // ================================
  // 掃碼階段（一次只出現 1 樣商品）
  // ================================
  function enterScanningPhase() {
    phase = 'scanning';
    checkoutList.innerHTML = '';
    checkoutTotalEl.textContent = '總計：0 G';
    scanErrorEl.textContent = '';
    checkoutPanel.hidden = false;

    showNextCounterItem();
  }

  function showNextCounterItem() {
    if (pendingItems.length > 0) {
      const next = pendingItems[0];
      counterItemImg.src = next.icon;
      counterItemImg.alt = next.name;
      counterItemBtn.hidden = false;
    } else {
      counterItemBtn.hidden = true;
    }
  }

  counterItemBtn.addEventListener('click', () => {
    if (phase !== 'scanning' || pendingItems.length === 0) return;

    playSfx('../../assets/audio/sfx-beep.mp3');

    const item = pendingItems.shift();
    scannedItems.push(item);
    currentTotal += item.price;
    scanErrorEl.textContent = '';

    // 逐列新增（不合併）
    const li = document.createElement('li');
    li.className = 'checkout-row';
    li.innerHTML = `
      <span>${item.name} - x1</span>
      <span class="checkout-dots"></span>
      <span>${item.price} G</span>
    `;
    checkoutList.appendChild(li);
    checkoutList.scrollTop = checkoutList.scrollHeight;

    checkoutTotalEl.textContent = `總計：${currentTotal} G`;
    showNextCounterItem();
  });

  btnConfirmList.addEventListener('click', () => {
    if (phase !== 'scanning') return;

    if (pendingItems.length > 0) {
      scanErrorEl.textContent = '還有商品在櫃檯桌上，再確認看看吧!';
      return;
    }

    enterChangePhase();
  });

  // ================================
  // 找零階段（錢箱與金色小碟子）
  // ================================
  function calculateCustomerPayment(total) {
    // 模擬客人以常見大鈔或整數金額付款
    const candidates = [];
    const next10 = Math.ceil(total / 10) * 10;
    const next50 = Math.ceil(total / 50) * 50;
    const next100 = Math.ceil(total / 100) * 100;

    if (next10 >= total) candidates.push(next10);
    if (next50 >= total) candidates.push(next50);
    if (next100 >= total) candidates.push(next100);
    if (next50 + 50 >= total && next50 + 50 - total <= 100) candidates.push(next50 + 50);

    const unique = [...new Set(candidates)];
    return unique[Math.floor(Math.random() * unique.length)];
  }

  function enterChangePhase() {
    phase = 'change';
    customerPaid = calculateCustomerPayment(currentTotal);
    changeDue = customerPaid - currentTotal;

    notePaidEl.textContent = `${customerPaid} G`;
    noteDueEl.textContent = `${changeDue} G`;
    changeErrorEl.textContent = '';

    clearPlate();
    registerView.hidden = false;
  }

  function clearPlate() {
    plateMoney = [];
    plateBillsEl.innerHTML = '';
    plateCoinsEl.innerHTML = '';
  }

  // 點擊錢箱 5 個面額格子
  document.querySelectorAll('.cash-slot').forEach((slotBtn) => {
    slotBtn.addEventListener('click', () => {
      if (phase !== 'change') return;

      const value = Number(slotBtn.dataset.value);
      const type = slotBtn.dataset.type;

      if (type === 'bill') {
        playSfx('../../assets/audio/sfx-paper.mp3', 2000); // 只播前 2 秒
      } else {
        playSfx('../../assets/audio/sfx-coin.mp3');
      }

      addMoneyToPlate(value, type);
      changeErrorEl.textContent = '';
    });
  });

  function addMoneyToPlate(value, type) {
    const uid = `${Date.now()}_${Math.random()}`;
    plateMoney.push({ uid, value, type });

    const img = document.createElement('img');
    img.src = MONEY_ICONS[value];
    img.alt = `${value} G`;
    img.className = `plate-money-item ${type === 'bill' ? 'is-bill' : 'is-coin'}`;

    if (type === 'bill') {
      // 紙鈔：在下層，微幅錯落堆疊
      const left = 10 + Math.random() * 20;
      const top = 12 + Math.random() * 24;
      const rot = (Math.random() * 14) - 7;
      img.style.left = `${left}%`;
      img.style.top = `${top}%`;
      img.style.transform = `rotate(${rot}deg)`;
      plateBillsEl.appendChild(img);
    } else {
      // 硬幣：在上層，隨機散落於碟子內
      const left = 6 + Math.random() * 68;
      const top = 8 + Math.random() * 62;
      const rot = Math.random() * 360;
      img.style.left = `${left}%`;
      img.style.top = `${top}%`;
      img.style.transform = `rotate(${rot}deg)`;
      plateCoinsEl.appendChild(img);
    }

    // 點擊碟子上的單一錢幣／紙鈔可收回
    img.addEventListener('click', () => {
      plateMoney = plateMoney.filter((m) => m.uid !== uid);
      img.remove();
      changeErrorEl.textContent = '';
    });
  }

  btnClearPlate.addEventListener('click', () => {
    clearPlate();
    changeErrorEl.textContent = '';
  });

  btnFinishCheckout.addEventListener('click', () => {
    if (phase !== 'change') return;

    const currentSum = plateMoney.reduce((acc, m) => acc + m.value, 0);
    if (currentSum !== changeDue) {
      changeErrorEl.textContent = '好像不太正確喔！再確認看看吧。';
      return;
    }

    // 結帳成功：扣除庫存、增加存款、寫入帳本
    scannedItems.forEach((it) => {
      if (state.inventory[it.id] && state.inventory[it.id].stock > 0) {
        state.inventory[it.id].stock -= 1;
      }
    });

    state.money += currentTotal;
    todayRevenue += currentTotal;
    servedCount += 1;

    if (!Array.isArray(state.ledger)) state.ledger = [];
    state.ledger.push({
      time: clockEl.textContent,
      customer: currentCustomer.name,
      items: scannedItems.map((it) => ({ name: it.name, price: it.price })),
      total: currentTotal
    });

    RetailStore.saveState(state);

    // 回到櫃檯顯示「謝謝光臨～」
    registerView.hidden = true;
    checkoutPanel.hidden = true;
    phase = 'farewell';

    speechText.textContent = '謝謝光臨～歡迎下次再來！';
    speechHint.hidden = true;
    speechBubble.hidden = false;

    setTimeout(() => {
      if (phase === 'farewell') finishCustomerVisit();
    }, 1800);
  });

  function finishCustomerVisit() {
    phase = 'idle';
    speechBubble.hidden = true;
    customerImg.hidden = true;
    counterItemBtn.hidden = true;

    // 檢查是否已全部賣光
    if (getAvailableShelvedItems().length === 0) {
      btnEarlyClose.hidden = false;
    }

    scheduleNextCustomer();
  }

  // ================================
  // 提早結束與返回確認
  // ================================
  function endBusinessDay(reasonText) {
    isDayRunning = false;
    clearInterval(clockTimer);
    clearTimeout(nextCustomerTimer);

    showModal(
      '今日打烊',
      `${reasonText}\n\n今日接待客人：${servedCount} 位\n今日營業額：${todayRevenue} G`,
      [{
        label: '回到店鋪大廳',
        primary: true,
        onClick: () => { window.location.href = './shop.html'; }
      }]
    );
  }

  btnEarlyClose.addEventListener('click', () => {
    showModal(
      '提早打烊',
      '確定要提早結束今天的營業嗎？',
      [
        { label: '繼續營業', primary: false },
        {
          label: '確認打烊',
          primary: true,
          onClick: () => endBusinessDay('已提早結束今日營業！')
        }
      ]
    );
  });

  btnBack.addEventListener('click', () => {
    if (!isDayRunning) {
      window.location.href = './shop.html';
      return;
    }

    showModal(
      '結束今日營業',
      '現在離開將會直接結束今天的營業喔，確定要返回店鋪大廳嗎？',
      [
        { label: '繼續營業', primary: false },
        {
          label: '確認返回',
          primary: true,
          onClick: () => {
            isDayRunning = false;
            clearInterval(clockTimer);
            clearTimeout(nextCustomerTimer);
            window.location.href = './shop.html';
          }
        }
      ]
    );
  });
});
