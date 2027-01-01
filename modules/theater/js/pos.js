// modules/theater/js/pos.js
document.addEventListener('DOMContentLoaded', () => {
  const hudClockEl = document.getElementById('hud-clock');
  const btnBack = document.getElementById('btn-back');

  // 出餐檯元素
  const orderTitleEl = document.getElementById('order-title');
  const orderItemsEl = document.getElementById('order-items');
  const trayZone = document.getElementById('tray-zone');
  const toastEl = document.getElementById('counter-toast');
  const btnServe = document.getElementById('btn-serve');

  // 開始備餐 & 結算彈窗
  const startOverlay = document.getElementById('kitchen-start-overlay');
  const btnStartKitchen = document.getElementById('btn-start-kitchen');
  const summaryOverlay = document.getElementById('summary-overlay');
  const summaryDetailsEl = document.getElementById('summary-details');
  const btnFinishDay = document.getElementById('btn-finish-day');

  const ASSET_BASE = '../../assets/theater/counter/';
  const AUDIO_BASE = '../../assets/audio/';
  const MAX_TRAY_ITEMS = 4;
  const KITCHEN_DURATION_SEC = 180; // 14:00 ~ 17:00（3 分鐘 = 180 秒，1 秒 = 1 遊戲分鐘）

  // 顯示物件圖檔對照表
  const ITEM_IMAGES = {
    popcorn_plain:   `${ASSET_BASE}sfx-popcorn.png`,
    popcorn_caramel: `${ASSET_BASE}sfx-crpopcorn.png`,
    popcorn_choco:   `${ASSET_BASE}sfx-chocpopcorn.png`,
    cup_empty:       `${ASSET_BASE}sfx-cup.png`,
    drink_black:     `${ASSET_BASE}sfx-blacktea.png`,
    drink_green:     `${ASSET_BASE}sfx-greentea.png`,
    drink_coffee:    `${ASSET_BASE}sfx-coffee.png`,
    drink_milktea:   `${ASSET_BASE}sfx-milktea.png`
  };

  // 品項名稱與單價對照
  const ITEM_META = {
    popcorn_plain:   { name: '原味爆米花',   price: 8,  category: 'popcorn' },
    popcorn_caramel: { name: '焦糖爆米花',   price: 12, category: 'popcorn' },
    popcorn_choco:   { name: '巧克力爆米花', price: 14, category: 'popcorn' },
    drink_black:     { name: '紅茶',         price: 8,  category: 'drink' },
    drink_green:     { name: '綠茶',         price: 10, category: 'drink' },
    drink_coffee:    { name: '咖啡',         price: 12, category: 'drink' },
    drink_milktea:   { name: '奶茶',         price: 15, category: 'drink' }
  };

  // ================================
  // 音效播放工具（支援指定起訖秒數）
  // ================================
  function playSfxSegment(filename, startSec = 0, durationMs = null) {
    try {
      const audio = new Audio(`${AUDIO_BASE}${filename}`);
      audio.volume = 0.85;

      const startPlayback = () => {
        if (startSec > 0) {
          audio.currentTime = startSec;
        }
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
        if (durationMs && durationMs > 0) {
          setTimeout(() => {
            audio.pause();
          }, durationMs);
        }
      };

      if (startSec > 0) {
        audio.addEventListener('loadedmetadata', startPlayback, { once: true });
        audio.load();
      } else {
        startPlayback();
      }
    } catch (_) {}
  }

  // ================================
  // 出餐檯狀態
  // ================================
  // 目前先內建 3 筆範例訂單供測試（後續將由第一階段售票動態傳入）
  let pendingOrders = [
    {
      guestLabel: '第 1 組',
      items: { popcorn_caramel: 2, drink_black: 1, drink_milktea: 1 },
      remaining: { popcorn_caramel: 2, drink_black: 1, drink_milktea: 1 }
    },
    {
      guestLabel: '第 2 組',
      items: { popcorn_plain: 1, popcorn_choco: 1, drink_green: 2 },
      remaining: { popcorn_plain: 1, popcorn_choco: 1, drink_green: 2 }
    },
    {
      guestLabel: '第 3 組',
      items: { popcorn_choco: 2, drink_coffee: 1 },
      remaining: { popcorn_choco: 2, drink_coffee: 1 }
    }
  ];

  let currentOrderIdx = 0;
  let trayItems = [];
  let uidCounter = 1;
  let toastTimer = null;

  let isKitchenRunning = false;
  let elapsedSec = 0;
  let clockTimer = null;
  let completedOrderCount = 0;
  let completedFoodRevenue = 0;

  // ================================
  // 提示訊息
  // ================================
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2000);
  }

  // ================================
  // 右上角時鐘（14:00 ~ 17:00）
  // ================================
  function updateClockDisplay() {
    const totalMinutes = 14 * 60 + Math.min(elapsedSec, KITCHEN_DURATION_SEC);
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    hudClockEl.textContent = `${hh}:${mm}`;
    hudClockEl.classList.toggle('is-urgent', KITCHEN_DURATION_SEC - elapsedSec <= 30);
  }

  function startKitchenTimer() {
    if (isKitchenRunning) return;
    isKitchenRunning = true;
    startOverlay.classList.remove('is-open');
    startOverlay.setAttribute('aria-hidden', 'true');

    renderOrderBanner();
    updateClockDisplay();

    clockTimer = setInterval(() => {
      elapsedSec += 1;
      updateClockDisplay();
      if (elapsedSec >= KITCHEN_DURATION_SEC) {
        finishKitchenPhase();
      }
    }, 1000);
  }

  // ================================
  // 渲染上方點餐單
  // ================================
  function renderOrderBanner() {
    const order = pendingOrders[currentOrderIdx];
    if (!order) {
      orderTitleEl.textContent = '所有餐點皆已完成！';
      orderItemsEl.innerHTML = '';
      return;
    }

    const leftCount = pendingOrders.length - currentOrderIdx;
    orderTitleEl.textContent = `${order.guestLabel} 點餐單（剩餘 ${leftCount} 筆）`;

    orderItemsEl.innerHTML = '';
    Object.entries(order.items).forEach(([itemId, totalQty]) => {
      const remQty = order.remaining[itemId] || 0;
      const meta = ITEM_META[itemId];
      if (!meta) return;

      const span = document.createElement('span');
      span.className = `order-item-chip${remQty <= 0 ? ' is-done' : ''}`;
      span.textContent = remQty <= 0
        ? `${meta.name} ×${totalQty} ✓`
        : `${meta.name} ×${remQty}`;
      orderItemsEl.appendChild(span);
    });
  }

  // ================================
  // 托盤 4 格精準座標規則
  // ================================
  function getSlotPositions(popcornCount, drinkCount) {
    if (drinkCount === 0) {
      const slots = [
        { left: 28, bottom: 24, z: 10 },
        { left: 60, bottom: 24, z: 10 },
        { left: 42, bottom: 12, z: 20 },
        { left: 75, bottom: 12, z: 20 }
      ];
      return { popcornSlots: slots.slice(0, popcornCount), drinkSlots: [] };
    }

    if (popcornCount === 0) {
      const slots = [
        { left: 25, bottom: 24, z: 20 },
        { left: 41, bottom: 14, z: 25 },
        { left: 58, bottom: 24, z: 20 },
        { left: 74, bottom: 14, z: 25 }
      ];
      return { popcornSlots: [], drinkSlots: slots.slice(0, drinkCount) };
    }

    if (popcornCount === 1) {
      return {
        popcornSlots: [{ left: 29, bottom: 22, z: 10 }],
        drinkSlots: [
          { left: 41, bottom: 13, z: 22 },
          { left: 58, bottom: 23, z: 20 },
          { left: 74, bottom: 13, z: 22 }
        ].slice(0, drinkCount)
      };
    }

    if (popcornCount === 2) {
      return {
        popcornSlots: [
          { left: 30, bottom: 22, z: 10 },
          { left: 66, bottom: 22, z: 10 }
        ],
        drinkSlots: [
          { left: 38, bottom: 12, z: 22 },
          { left: 74, bottom: 12, z: 22 }
        ].slice(0, drinkCount)
      };
    }

    return {
      popcornSlots: [
        { left: 27, bottom: 24, z: 10 },
        { left: 63, bottom: 24, z: 10 },
        { left: 42, bottom: 12, z: 16 }
      ],
      drinkSlots: [
        { left: 74, bottom: 13, z: 25 }
      ]
    };
  }

  function renderTray() {
    trayZone.innerHTML = '';
    const popcorns = trayItems.filter((item) => item.category === 'popcorn');
    const drinks = trayItems.filter((item) => item.category === 'drink');
    const { popcornSlots, drinkSlots } = getSlotPositions(popcorns.length, drinks.length);

    popcorns.forEach((item, idx) => {
      const pos = popcornSlots[idx];
      if (pos) trayZone.appendChild(createTrayItemEl(item, pos));
    });

    drinks.forEach((item, idx) => {
      const pos = drinkSlots[idx];
      if (pos) trayZone.appendChild(createTrayItemEl(item, pos));
    });
  }

  function createTrayItemEl(item, pos) {
    const wrap = document.createElement('div');
    wrap.className = `tray-item type-${item.category} item-${item.id}`;
    wrap.style.left = `${pos.left}%`;
    wrap.style.bottom = `${pos.bottom}%`;
    wrap.style.zIndex = pos.z;
    wrap.title = '點擊可移除此品項';
    wrap.innerHTML = `<img src="${ITEM_IMAGES[item.id]}" alt="${item.id}" />`;

    wrap.addEventListener('click', () => {
      if (!isKitchenRunning) return;
      trayItems = trayItems.filter((t) => t.uid !== item.uid);
      renderTray();
    });

    return wrap;
  }

  // ================================
  // 檯面組裝與音效觸發
  // ================================
  function handleCounterAction(action) {
    if (!isKitchenRunning) return;

    // 舀爆米花：播放 sfx-pouringpopcorn.mp3 前 2 秒（0s ~ 2s）
    if (action === 'popcorn') {
      if (trayItems.length >= MAX_TRAY_ITEMS) {
        showToast('出餐盤已滿（最多 4 份）！');
        return;
      }
      playSfxSegment('sfx-pouringpopcorn.mp3', 0, 2000);
      trayItems.push({ uid: uidCounter++, category: 'popcorn', id: 'popcorn_plain' });
      renderTray();
      return;
    }

    // 擠糖漿：播放 sfx-bottle.mp3
    if (action === 'syrup-caramel' || action === 'syrup-choco') {
      const popcorns = trayItems.filter((t) => t.category === 'popcorn');
      if (popcorns.length === 0) {
        showToast('請先點擊爆米花機取得原味爆米花！');
        return;
      }
      playSfxSegment('sfx-bottle.mp3', 0, null);
      const targetId = action === 'syrup-caramel' ? 'popcorn_caramel' : 'popcorn_choco';
      const plainTarget = [...popcorns].reverse().find((t) => t.id === 'popcorn_plain');
      const target = plainTarget || popcorns[popcorns.length - 1];
      target.id = targetId;
      renderTray();
      return;
    }

    // 拿空紙杯
    if (action === 'cup') {
      if (trayItems.length >= MAX_TRAY_ITEMS) {
        showToast('出餐盤已滿（最多 4 份）！');
        return;
      }
      trayItems.push({ uid: uidCounter++, category: 'drink', id: 'cup_empty' });
      renderTray();
      return;
    }

    // 倒飲料：播放 sfx-fillingwater.mp3 的 1~3 秒（start=1s, duration=2000ms）
    if (action.startsWith('drink-')) {
      const drinkMap = {
        'drink-black':   'drink_black',
        'drink-green':   'drink_green',
        'drink-coffee':  'drink_coffee',
        'drink-milktea': 'drink_milktea'
      };
      const emptyCup = trayItems.find((t) => t.id === 'cup_empty');
      if (!emptyCup) {
        showToast('請先點擊右側紙杯取得空飲料杯！');
        return;
      }
      playSfxSegment('sfx-fillingwater.mp3', 1, 2000);
      emptyCup.id = drinkMap[action];
      renderTray();
    }
  }

  // ================================
  // 出餐驗證（支援分批出餐，錯誤顯示指定提示）
  // ================================
  function handleServe() {
    if (!isKitchenRunning) return;

    const order = pendingOrders[currentOrderIdx];
    if (!order) return;

    if (trayItems.length === 0) {
      showToast('托盤上目前沒有餐點！');
      return;
    }

    if (trayItems.some((t) => t.id === 'cup_empty')) {
      showToast('好像不太正確，請再確認看看。');
      return;
    }

    // 統計托盤上的各品項數量
    const trayCounts = {};
    trayItems.forEach((t) => {
      trayCounts[t.id] = (trayCounts[t.id] || 0) + 1;
    });

    // 檢查托盤上的每一項是否皆符合目前點餐單的剩餘需求
    const isValidBatch = Object.entries(trayCounts).every(([itemId, qty]) => {
      const needed = order.remaining[itemId] || 0;
      return needed >= qty;
    });

    if (!isValidBatch) {
      showToast('好像不太正確，請再確認看看。');
      return;
    }

    // 扣除目前點餐單的剩餘數量，並記錄餐飲收入
    Object.entries(trayCounts).forEach(([itemId, qty]) => {
      order.remaining[itemId] -= qty;
      const meta = ITEM_META[itemId];
      if (meta) completedFoodRevenue += meta.price * qty;
    });

    trayItems = [];
    renderTray();

    // 檢查該組點餐單是否全部出完
    const allDone = Object.values(order.remaining).every((q) => q <= 0);
    if (allDone) {
      completedOrderCount += 1;
      currentOrderIdx += 1;
      showToast('出餐完成！');
    } else {
      showToast('已送出這批餐點，請繼續完成剩餘品項！');
    }

    renderOrderBanner();

    // 若 17:00 前已全部出完，直接進入今日結算
    if (currentOrderIdx >= pendingOrders.length) {
      finishKitchenPhase();
    }
  }

  // ================================
  // 結束出餐階段與結算（含未完成訂單 1.2 倍扣款）
  // ================================
  function finishKitchenPhase() {
    isKitchenRunning = false;
    clearInterval(clockTimer);

    const unfinishedOrders = pendingOrders.slice(currentOrderIdx);
    let penaltyTotal = 0;

    unfinishedOrders.forEach((order) => {
      let orderPrice = 0;
      Object.entries(order.items).forEach(([itemId, qty]) => {
        const meta = ITEM_META[itemId];
        if (meta) orderPrice += meta.price * qty;
      });
      penaltyTotal += Math.round(orderPrice * 1.2);
    });

    let html = `
      <div class="summary-row"><span>已完成出餐筆數</span><span>${completedOrderCount} 筆</span></div>
      <div class="summary-row"><span>今日餐飲收入</span><span>+${completedFoodRevenue} G</span></div>
    `;

    if (unfinishedOrders.length > 0) {
      html += `
        <div class="summary-row is-penalty">
          <span>今日未完成出餐（${unfinishedOrders.length} 筆），扣除費用</span>
          <span>-${penaltyTotal} G</span>
        </div>
      `;
    }

    const netFood = completedFoodRevenue - penaltyTotal;
    html += `
      <hr style="border:none;border-top:1.5px dashed #bfa586;margin:10px 0;" />
      <div class="summary-row"><span>本階段淨結算</span><span>${netFood >= 0 ? '+' : ''}${netFood} G</span></div>
    `;

    summaryDetailsEl.innerHTML = html;
    summaryOverlay.classList.add('is-open');
    summaryOverlay.setAttribute('aria-hidden', 'false');
  }

  // ================================
  // 事件綁定
  // ================================
  document.querySelectorAll('.counter-obj').forEach((btn) => {
    btn.addEventListener('click', () => handleCounterAction(btn.dataset.action));
  });

  btnStartKitchen.addEventListener('click', startKitchenTimer);
  btnServe.addEventListener('click', handleServe);

  function goBackToLobby() {
    clearInterval(clockTimer);
    if (window.UniTransition && typeof UniTransition.navigateTo === 'function') {
      UniTransition.navigateTo('./theater.html', { keepBgm: false });
    } else {
      window.location.href = './theater.html';
    }
  }

  btnBack.addEventListener('click', goBackToLobby);
  btnFinishDay.addEventListener('click', goBackToLobby);

  updateClockDisplay();
});
