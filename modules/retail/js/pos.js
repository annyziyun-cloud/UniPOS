// modules/retail/js/pos.js
document.addEventListener('DOMContentLoaded', () => {
  // ================================
  // 常數設定
  // ================================
  const DAY_START_MIN = 7 * 60;       // 07:00
  const DAY_END_MIN = 12 * 60;        // 12:00（共 5 遊戲小時 = 現實 5 分鐘）
  const TOTAL_REAL_SEC = 5 * 60;      // 現實 5 分鐘（1 分鐘 = 1 遊戲小時）
  const CUSTOMER_INTERVAL_MS = 15000; // 結帳後固定 15 秒來下一位客人
  const FAREWELL_DURATION_MS = 1800;
  const OCCUPIED_TOKEN = '__OCCUPIED__';

  const SFX_PATHS = {
    beep: '../../assets/audio/sfx-beep.mp3',
    coin: '../../assets/audio/sfx-coin.mp3',
    paper: '../../assets/audio/sfx-paper.mp3'
  };

  // 8 位客人專屬立繪對位（縮小倍率，避免卡到櫃檯與上方木樑）
  const CUSTOMERS = [
    { name: 'Clara',    img: '../../assets/customer/Clara.png',    x: 85, y: 4, scale: 0.96 },
    { name: 'Damon',    img: '../../assets/customer/Damon.png',    x: 42, y: 2, scale: 1.06 },
    { name: 'Elio',     img: '../../assets/customer/Elio.png',     x: 58, y: 6, scale: 0.90 },
    { name: 'Elysia',   img: '../../assets/customer/Elysia.png',   x: 88, y: 4, scale: 0.98 },
    { name: 'Harvey',   img: '../../assets/customer/Harvey.png',   x: 48, y: 4, scale: 0.92 },
    { name: 'Lyra',     img: '../../assets/customer/Lyra.png',     x: 19, y: 4, scale: 0.92 },
    { name: 'Morrigan', img: '../../assets/customer/Morrigan.png', x: 17, y: 6, scale: 0.92 },
    { name: 'Soren',    img: '../../assets/customer/Soren.png',    x: 66, y: 4, scale: 0.92 }
  ];

  const GREETINGS = [
    '你好～請問今天有開嗎？我想買些東西。',
    '嗨！路過聞到魔藥的香氣就進來看看了。',
    '早安～這些剛好是我今天需要的！',
    '午安，麻煩幫我結帳這些商品喔。',
    '哈囉！聽說這間雜貨舖的商品很齊全呢。',
    '打擾了，今天有進什麼新鮮的貨嗎？',
    '太好了，剛好趕在出門前來補個貨。',
    '你好呀，這幾樣我找了好久，終於在這裡看到了！',
    '嗨～店裡今天也好溫馨呢，麻煩幫我算一下這些。',
    '不好意思，請問這幾樣可以幫我打包嗎？',
    '聽鎮上的人推薦才過來的，這些看起來品質都很棒！',
    '早安！今天天氣真好，順路來逛逛順便買點東西。',
    '嘿，老闆！我又來光顧啦，今天想帶走這幾樣。',
    '您好，這幾樣商品請幫我結帳，謝謝。',
    '哇，架上擺得好整齊～我挑好了，麻煩結帳喔！'
  ];

  const MONEY_ICONS = {
    1: '../../assets/store/money/icon-1g.png',
    5: '../../assets/store/money/icon-5g.png',
    10: '../../assets/store/money/icon-10g.png',
    50: '../../assets/store/money/icon-50g.png',
    100: '../../assets/store/money/icon-100g.png'
  };

  const ITEM_MAP = new Map(RETAIL_ITEMS.map((item) => [item.id, item]));

  // ================================
  // DOM 元件
  // ================================
  const shopNameEl = document.getElementById('pos-shop-name');
  const clockEl = document.getElementById('pos-clock');
  const btnBack = document.getElementById('btn-pos-back');
  const btnEarlyClose = document.getElementById('btn-early-close');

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
  const modalBoxEl = modalEl.querySelector('.pos-modal-box');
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
  const state = RetailStore.getState();
  let isDayRunning = false;
  let elapsedSec = 0;
  let clockTimer = null;
  let nextCustomerTimer = null;
  let farewellTimer = null;

  let maxCustomersToday = 5;
  let servedCount = 0;
  let todayRevenue = 0;
  let customerQueue = [];

  let currentCustomer = null;
  let pendingItems = [];
  let scannedItems = [];
  let currentTotal = 0;
  let customerPaid = 0;
  let changeDue = 0;
  let plateMoney = [];
  let phase = 'idle'; // idle | greeting | scanning | change | farewell

  // ================================
  // 工具函式
  // ================================
  function clearAllTimers() {
    clearInterval(clockTimer);
    clearTimeout(nextCustomerTimer);
    clearTimeout(farewellTimer);
    clockTimer = null;
    nextCustomerTimer = null;
    farewellTimer = null;
  }

  function getAvailableShelvedItems() {
    if (!Array.isArray(state.shelf)) return [];
    const uniqueIds = [...new Set(state.shelf.filter((id) => id && id !== OCCUPIED_TOKEN))];
    return uniqueIds
      .map((id) => {
        const item = ITEM_MAP.get(id);
        const rec = state.inventory[id];
        if (!item || !rec || rec.stock <= 0) return null;
        return { item, stock: rec.stock, price: rec.price };
      })
      .filter(Boolean);
  }

  function showSoldOutState() {
    btnEarlyClose.hidden = false;
    waitingBadge.textContent = '架上商品已全部售完！可點擊右上角「提早結束」。';
    waitingBadge.hidden = false;
  }

  function formatClock(totalMin) {
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function showModal(title, message, buttons, { isPaper = false } = {}) {
    modalBoxEl.classList.toggle('is-paper', isPaper);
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

  function goToShop() {
    window.location.href = './shop.html';
  }

  // ================================
  // 初始化與開場檢查
  // ================================
  shopNameEl.textContent = state.shopName || 'XXX';
  clockEl.textContent = '07:00';

  if (getAvailableShelvedItems().length < 3) {
    showModal(
      '無法開始營業',
      '好像商品種類有點少，記得先去進貨並上架商品唷！',
      [{ label: '返回店鋪', primary: true, onClick: goToShop }]
    );
  } else {
    showModal(
      '準備營業',
      '準備好迎接今天的客人了嗎？翻開招牌開始營業吧！',
      [
        { label: '先等等', primary: false, onClick: goToShop },
        { label: '開始營業', primary: true, onClick: startBusinessDay }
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

  function scheduleNextCustomer(customDelayMs = CUSTOMER_INTERVAL_MS) {
    if (!isDayRunning) return;

    if (getAvailableShelvedItems().length === 0) {
      showSoldOutState();
      return;
    }

    if (servedCount >= maxCustomersToday || customerQueue.length === 0) {
      btnEarlyClose.hidden = false;
      waitingBadge.textContent = '今日好像沒有客人了~ 結束營業吧!';
      waitingBadge.hidden = false;
      return;
    }

    waitingBadge.textContent = '正在等待下一位客人光臨…';
    waitingBadge.hidden = false;

    nextCustomerTimer = setTimeout(() => {
      if (isDayRunning) spawnCustomer();
    }, customDelayMs);
  }

  // ================================
  // 客人上門與訂單生成
  // ================================
  function spawnCustomer() {
    const available = getAvailableShelvedItems();
    if (available.length === 0) {
      showSoldOutState();
      return;
    }

    waitingBadge.hidden = true;
    currentCustomer = customerQueue.shift();

    // 隨機挑選 1～4 件商品（不超過倉庫現有庫存）
    const desiredCount = Math.floor(Math.random() * 4) + 1;
    const tempStock = Object.fromEntries(available.map((a) => [a.item.id, a.stock]));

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

    // 套用該客人專屬的水平置中與縮放校正
    customerImg.src = currentCustomer.img;
    customerImg.alt = currentCustomer.name;
    customerImg.style.transform = `translateX(-${currentCustomer.x}%) translateY(${currentCustomer.y}%) scale(${currentCustomer.scale})`;
    customerImg.hidden = false;

    checkoutPanel.hidden = true;
    counterItemBtn.hidden = true;

    phase = 'greeting';
    speechBubble.classList.remove('is-player');
    speechText.textContent = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
    speechHint.hidden = false;
    speechBubble.hidden = false;
  }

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

    playSfx(SFX_PATHS.beep);

    const item = pendingItems.shift();
    scannedItems.push(item);
    currentTotal += item.price;
    scanErrorEl.textContent = '';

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
    const next10 = Math.ceil(total / 10) * 10;
    const next50 = Math.ceil(total / 50) * 50;
    const next100 = Math.ceil(total / 100) * 100;
    const candidates = [next10, next50, next100];

    if (next50 + 50 - total <= 100) {
      candidates.push(next50 + 50);
    }

    const unique = [...new Set(candidates.filter((val) => val >= total))];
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

  document.querySelectorAll('.cash-slot').forEach((slotBtn) => {
    slotBtn.addEventListener('click', () => {
      if (phase !== 'change') return;

      const value = Number(slotBtn.dataset.value);
      const type = slotBtn.dataset.type;

      if (type === 'bill') {
        playSfx(SFX_PATHS.paper, 2000);
      } else {
        playSfx(SFX_PATHS.coin);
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
      const left = 6 + Math.random() * 22;
      const top = 6 + Math.random() * 18;
      const rot = Math.random() * 12 - 6;
      img.style.left = `${left}%`;
      img.style.top = `${top}%`;
      img.style.transform = `rotate(${rot}deg)`;
      plateBillsEl.appendChild(img);
    } else {
      const left = 4 + Math.random() * 72;
      const top = 4 + Math.random() * 44;
      const rot = Math.random() * 360;
      img.style.left = `${left}%`;
      img.style.top = `${top}%`;
      img.style.transform = `rotate(${rot}deg)`;
      plateCoinsEl.appendChild(img);
    }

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

    registerView.hidden = true;
    checkoutPanel.hidden = true;
    phase = 'farewell';

    speechBubble.classList.add('is-player');
    speechText.textContent = '謝謝光臨～歡迎下次再來！';
    speechHint.hidden = true;
    speechBubble.hidden = false;

    farewellTimer = setTimeout(() => {
      if (phase === 'farewell') finishCustomerVisit();
    }, FAREWELL_DURATION_MS);
  });

  function finishCustomerVisit() {
    clearTimeout(farewellTimer);
    farewellTimer = null;

    phase = 'idle';
    speechBubble.hidden = true;
    customerImg.hidden = true;
    counterItemBtn.hidden = true;

    if (getAvailableShelvedItems().length === 0) {
      btnEarlyClose.hidden = false;
    }

    scheduleNextCustomer(CUSTOMER_INTERVAL_MS);
  }

  // ================================
  // 提早結束與返回確認
  // ================================
  function endBusinessDay(reasonText) {
    isDayRunning = false;
    clearAllTimers();

    showModal(
      '今日打烊',
      `${reasonText}\n\n今日接待客人：${servedCount} 位\n今日營業額：${todayRevenue} G`,
      [{ label: '回到店鋪大廳', primary: true, onClick: goToShop }],
      { isPaper: true }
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
          onClick: () => endBusinessDay('已結束今日營業！')
        }
      ]
    );
  });

  btnBack.addEventListener('click', () => {
    if (!isDayRunning) {
      goToShop();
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
            clearAllTimers();
            goToShop();
          }
        }
      ]
    );
  });
});
