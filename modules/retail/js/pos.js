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

  const BAG_PRICE = 2;
  const WRAP_PRICE = 10;

  const SFX_PATHS = {
    beep: '../../assets/audio/sfx-beep.mp3',
    coin: '../../assets/audio/sfx-coin.mp3',
    paper: '../../assets/audio/sfx-paper.mp3'
  };

  const RIBBONS = [
    { id: 'w', label: '白色緞帶', img: '../../assets/store/package/ribbon-w.png' },
    { id: 'g', label: '綠色緞帶', img: '../../assets/store/package/ribbon-g.png' },
    { id: 'p', label: '粉色緞帶', img: '../../assets/store/package/ribbon-p.png' }
  ];

  const FLOWERS = [
    { id: 'babysbreath', label: '滿天星', img: '../../assets/store/package/flower-babysbreath.png' },
    { id: 'bunnytails',  label: '兔尾草', img: '../../assets/store/package/flower-bunnytails.png' },
    { id: 'lavender',    label: '薰衣草', img: '../../assets/store/package/flower-lavender.png' }
  ];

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
    '不好意思，請問這幾樣可以幫我結帳嗎？',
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
  const counterExtras = document.getElementById('counter-extras');
  const btnAddonBag = document.getElementById('btn-addon-bag');
  const btnAddonWrap = document.getElementById('btn-addon-wrap');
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

  // 包裝小遊戲元件
  const wrapView = document.getElementById('wrap-view');
  const btnWrapAction = document.getElementById('btn-wrap-action');
  const wrapOpenBox = document.getElementById('wrap-open-box');
  const wrapDropZone = document.getElementById('wrap-drop-zone');
  const wrapPackedItems = document.getElementById('wrap-packed-items');
  const wrapClosedBox = document.getElementById('wrap-closed-box');
  const wrapFlowerLayer = document.getElementById('wrap-flower-layer');
  const wrapRibbonLayer = document.getElementById('wrap-ribbon-layer');
  const wrapErrorEl = document.getElementById('wrap-error');
  const wrapRequestPill = document.getElementById('wrap-request-pill');
  const wrapPanelTitle = document.getElementById('wrap-panel-title');
  const wrapItemsTray = document.getElementById('wrap-items-tray');
  const wrapRibbonChoices = document.getElementById('wrap-ribbon-choices');
  const wrapFlowerChoices = document.getElementById('wrap-flower-choices');
  const wrapChoiceBtns = document.querySelectorAll('.wrap-choice-btn');

  const modalEl = document.getElementById('pos-modal');
  const modalBoxEl = modalEl.querySelector('.pos-modal-box');
  const modalTitleEl = document.getElementById('pos-modal-title');
  const modalMsgEl = document.getElementById('pos-modal-msg');
  const modalActionsEl = document.getElementById('pos-modal-actions');

  // ================================
  // 音效播放
  // ================================
  let clickAudioCtx = null;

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

  function playSoftClick() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!clickAudioCtx) clickAudioCtx = new AudioCtx();
      if (clickAudioCtx.state === 'suspended') clickAudioCtx.resume();

      const now = clickAudioCtx.currentTime;
      const osc = clickAudioCtx.createOscillator();
      const gain = clickAudioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.055);

      const vol = getSfxVolume() * 0.22;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain);
      gain.connect(clickAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    } catch (_) {}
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

  // 加購與包裝狀態
  let customerAddon = null;     // null | 'bag' | 'wrap'
  let addonScanned = false;
  let wrapSpec = null;          // { ribbon, flower }
  let wrapStep = 'pack';        // pack | ribbon | flower | done
  let unpackList = [];          // 尚未放入盒子的商品

  let phase = 'idle';           // idle | greeting | scanning | change | wrapping | farewell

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

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function goToShop() {
    window.location.href = './shop.html';
  }

  function updateCheckoutTotal() {
    checkoutTotalEl.textContent = `總計：${currentTotal} G`;
  }

  function appendCheckoutRow(label, price) {
    const li = document.createElement('li');
    li.className = 'checkout-row';
    li.innerHTML = `
      <span>${label}</span>
      <span class="checkout-dots"></span>
      <span>${price} G</span>
    `;
    checkoutList.appendChild(li);
    checkoutList.scrollTop = checkoutList.scrollHeight;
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

    const desiredCount = Math.floor(Math.random() * 4) + 1;
    const tempStock = Object.fromEntries(available.map((a) => [a.item.id, a.stock]));

    pendingItems = [];
    for (let i = 0; i < desiredCount; i++) {
      const candidates = available.filter((a) => tempStock[a.item.id] > 0);
      if (candidates.length === 0) break;
      const pick = pickRandom(candidates);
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

    // 隨機決定是否需要「禮物包裝」或「加購紙袋」（兩者互斥）
    customerAddon = null;
    addonScanned = false;
    wrapSpec = null;

    const roll = Math.random();
    if (roll < 0.30) {
      customerAddon = 'wrap';
      wrapSpec = {
        ribbon: pickRandom(RIBBONS),
        flower: pickRandom(FLOWERS)
      };
    } else if (pendingItems.length >= 2 && roll < 0.65) {
      customerAddon = 'bag';
    }

    // 組合打招呼台詞
    let greetingMsg = pickRandom(GREETINGS);
    if (customerAddon === 'bag') {
      greetingMsg += `\n對了，東西有點多，可以加購一個牛皮紙袋嗎？（+${BAG_PRICE}G）`;
    } else if (customerAddon === 'wrap') {
      greetingMsg += `\n這份是要送人的，可以幫我用「${wrapSpec.ribbon.label}」搭配「${wrapSpec.flower.label}」包裝嗎？（+${WRAP_PRICE}G）`;
    }

    customerImg.src = currentCustomer.img;
    customerImg.alt = currentCustomer.name;
    customerImg.style.transform = `translateX(-${currentCustomer.x}%) translateY(${currentCustomer.y}%) scale(${currentCustomer.scale})`;
    customerImg.hidden = false;

    checkoutPanel.hidden = true;
    counterItemBtn.hidden = true;
    counterExtras.hidden = true;

    phase = 'greeting';
    speechBubble.classList.remove('is-player');
    speechText.textContent = greetingMsg;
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
  // 掃碼階段（商品 + 紙袋 / 包裝加購）
  // ================================
  function enterScanningPhase() {
    phase = 'scanning';
    checkoutList.innerHTML = '';
    updateCheckoutTotal();
    scanErrorEl.textContent = '';
    checkoutPanel.hidden = false;
    counterExtras.hidden = false;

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

    appendCheckoutRow(`${item.name} - x1`, item.price);
    updateCheckoutTotal();
    showNextCounterItem();
  });

  function handleAddonClick(type, label, price, notNeededMsg, alreadyAddedMsg) {
    if (phase !== 'scanning') return;

    if (customerAddon !== type) {
      scanErrorEl.textContent = notNeededMsg;
      return;
    }
    if (addonScanned) {
      scanErrorEl.textContent = alreadyAddedMsg;
      return;
    }

    playSfx(SFX_PATHS.beep);
    addonScanned = true;
    currentTotal += price;
    scanErrorEl.textContent = '';

    appendCheckoutRow(`${label} - x1`, price);
    updateCheckoutTotal();
  }

  btnAddonBag.addEventListener('click', () => {
    handleAddonClick(
      'bag',
      '牛皮紙袋',
      BAG_PRICE,
      '客人好像不需要加購紙袋。',
      '已經加購過牛皮紙袋囉！'
    );
  });

  btnAddonWrap.addEventListener('click', () => {
    handleAddonClick(
      'wrap',
      '禮物包裝',
      WRAP_PRICE,
      '客人好像不需要禮物包裝。',
      '已經加入禮物包裝服務囉！'
    );
  });

  btnConfirmList.addEventListener('click', () => {
    if (phase !== 'scanning') return;

    if (pendingItems.length > 0) {
      scanErrorEl.textContent = '還有商品在櫃檯桌上，再確認看看吧!';
      return;
    }
    if (customerAddon === 'bag' && !addonScanned) {
      scanErrorEl.textContent = '客人剛剛有說需要加購牛皮紙袋喔！';
      return;
    }
    if (customerAddon === 'wrap' && !addonScanned) {
      scanErrorEl.textContent = '客人剛剛有說需要禮物包裝服務喔！';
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
    return pickRandom(unique);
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
      const left = 10 + Math.random() * 56;
      const top = 10 + Math.random() * 40;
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

    // 扣除商品庫存並記帳
    scannedItems.forEach((it) => {
      if (state.inventory[it.id] && state.inventory[it.id].stock > 0) {
        state.inventory[it.id].stock -= 1;
      }
    });

    state.money += currentTotal;
    todayRevenue += currentTotal;
    servedCount += 1;

    const ledgerItems = scannedItems.map((it) => ({ name: it.name, price: it.price }));
    if (customerAddon === 'bag') ledgerItems.push({ name: '牛皮紙袋', price: BAG_PRICE });
    if (customerAddon === 'wrap') ledgerItems.push({ name: '禮物包裝', price: WRAP_PRICE });

    if (!Array.isArray(state.ledger)) state.ledger = [];
    state.ledger.push({
      time: clockEl.textContent,
      customer: currentCustomer.name,
      items: ledgerItems,
      total: currentTotal
    });

    RetailStore.saveState(state);

    registerView.hidden = true;
    checkoutPanel.hidden = true;
    counterExtras.hidden = true;

    if (customerAddon === 'wrap') {
      enterWrapPhase();
    } else {
      showFarewell();
    }
  });

  // ================================
  // 階段三：禮物包裝小遊戲
  // ================================
  function enterWrapPhase() {
    phase = 'wrapping';
    wrapStep = 'pack';
    unpackList = scannedItems.map((it, idx) => ({ ...it, uid: `pack_${idx}` }));

    wrapErrorEl.textContent = '';
    wrapRequestPill.innerHTML = `想要 <u>${wrapSpec.ribbon.label}</u> 搭配 <u>${wrapSpec.flower.label}</u>`;

    // 重置盒子與圖層
    wrapOpenBox.hidden = false;
    wrapClosedBox.hidden = true;
    wrapClosedBox.classList.remove('is-closing');
    wrapPackedItems.innerHTML = '';
    wrapFlowerLayer.hidden = true;
    wrapFlowerLayer.src = '';
    wrapRibbonLayer.hidden = true;
    wrapRibbonLayer.src = '';

    // 重置右側選項區（Step 1：裝箱）
    wrapPanelTitle.textContent = '請將商品放入盒中：';
    wrapItemsTray.hidden = false;
    wrapRibbonChoices.hidden = true;
    wrapFlowerChoices.hidden = true;

    wrapChoiceBtns.forEach((b) => b.classList.remove('is-selected'));

    btnWrapAction.textContent = '確認包裝';
    btnWrapAction.disabled = true;

    renderUnpackTray();
    wrapView.hidden = false;
  }

  function renderUnpackTray() {
    wrapItemsTray.innerHTML = '';

    if (unpackList.length === 0) {
      wrapItemsTray.innerHTML = '<p style="color:#7d624c;font-weight:800;">商品已全部放進盒子裡囉！</p>';
      btnWrapAction.disabled = false;
      return;
    }

    unpackList.forEach((item) => {
      const el = document.createElement('div');
      el.className = 'wrap-drag-item';
      el.draggable = true;
      el.innerHTML = `
        <img src="${item.icon}" alt="${item.name}" />
        <span>${item.name}</span>
      `;

      el.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', item.uid);
      });
      el.addEventListener('click', () => packItemIntoBox(item.uid));

      wrapItemsTray.appendChild(el);
    });
  }

  function packItemIntoBox(uid) {
    if (wrapStep !== 'pack') return;
    const idx = unpackList.findIndex((it) => it.uid === uid);
    if (idx === -1) return;

    const [item] = unpackList.splice(idx, 1);
    const img = document.createElement('img');
    img.src = item.icon;
    img.alt = item.name;
    img.className = 'packed-item-img';
    const stackIndex = wrapPackedItems.children.length;
    const offsetX = (stackIndex % 2 === 0 ? -1 : 1) * stackIndex * 3;
    const offsetY = -stackIndex * 2;
    const rot = (Math.random() * 14) - 7;
    img.style.zIndex = String(stackIndex + 1);
    img.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) rotate(${rot}deg)`;
    wrapPackedItems.appendChild(img);

    playSoftClick();
    wrapErrorEl.textContent = '';
    renderUnpackTray();
  }

  wrapDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (wrapStep === 'pack') wrapDropZone.classList.add('is-dragover');
  });

  wrapDropZone.addEventListener('dragleave', () => {
    wrapDropZone.classList.remove('is-dragover');
  });

  wrapDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    wrapDropZone.classList.remove('is-dragover');
    const uid = e.dataTransfer.getData('text/plain');
    if (uid) packItemIntoBox(uid);
  });

  btnWrapAction.addEventListener('click', () => {
    if (phase !== 'wrapping') return;

    if (wrapStep === 'pack') {
      if (unpackList.length > 0) {
        wrapErrorEl.textContent = '還有商品還沒放進禮物盒裡喔！';
        return;
      }

      wrapStep = 'ribbon';
      wrapErrorEl.textContent = '';
      playSfx(SFX_PATHS.paper, 1200);

      wrapOpenBox.hidden = true;
      wrapClosedBox.hidden = false;
      wrapClosedBox.classList.add('is-closing');

      wrapItemsTray.hidden = true;
      wrapPanelTitle.textContent = '選擇正確的緞帶：';
      wrapRibbonChoices.hidden = false;

      btnWrapAction.textContent = '包裝完成';
      btnWrapAction.disabled = true;
      return;
    }

    if (wrapStep === 'done') {
      playSoftClick();
      wrapView.hidden = true;
      showFarewell();
    }
  });

  // Step 3A：點選緞帶
  wrapRibbonChoices.querySelectorAll('.wrap-choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (wrapStep !== 'ribbon') return;
      const chosenId = btn.dataset.ribbon;

      if (chosenId !== wrapSpec.ribbon.id) {
        wrapErrorEl.textContent = '客人想要的似乎不是這個款式喔！';
        return;
      }

      playSfx(SFX_PATHS.paper, 1200);
      wrapErrorEl.textContent = '';
      wrapRibbonLayer.src = wrapSpec.ribbon.img;
      wrapRibbonLayer.hidden = false;

      wrapStep = 'flower';
      wrapPanelTitle.textContent = '選擇正確的花束：';
      wrapRibbonChoices.hidden = true;
      wrapFlowerChoices.hidden = false;
    });
  });

  // Step 3B：點選花束（疊在盒子上、緞帶下）
  wrapFlowerChoices.querySelectorAll('.wrap-choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (wrapStep !== 'flower') return;
      const chosenId = btn.dataset.flower;

      if (chosenId !== wrapSpec.flower.id) {
        wrapErrorEl.textContent = '客人想要的似乎不是這個款式喔！';
        return;
      }

      playSoftClick();
      wrapErrorEl.textContent = '';
      btn.classList.add('is-selected');
      wrapFlowerLayer.src = wrapSpec.flower.img;
      wrapFlowerLayer.hidden = false;

      wrapStep = 'done';
      btnWrapAction.disabled = false;
    });
  });

  // ================================
  // 送客與結束營業
  // ================================
  function showFarewell() {
    phase = 'farewell';
    speechBubble.classList.add('is-player');
    speechText.textContent = '謝謝光臨～歡迎下次再來！';
    speechHint.hidden = true;
    speechBubble.hidden = false;

    farewellTimer = setTimeout(() => {
      if (phase === 'farewell') finishCustomerVisit();
    }, FAREWELL_DURATION_MS);
  }

  function finishCustomerVisit() {
    clearTimeout(farewellTimer);
    farewellTimer = null;

    phase = 'idle';
    speechBubble.hidden = true;
    customerImg.hidden = true;
    counterItemBtn.hidden = true;
    counterExtras.hidden = true;

    if (getAvailableShelvedItems().length === 0) {
      btnEarlyClose.hidden = false;
    }

    scheduleNextCustomer(CUSTOMER_INTERVAL_MS);
  }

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
