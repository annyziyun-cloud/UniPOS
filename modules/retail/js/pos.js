// modules/retail/js/pos.js
document.addEventListener('DOMContentLoaded', () => {
  // ================================
  // 常數設定
  // ================================
  const CONFIG = {
    dayStartMin: 7 * 60,        // 07:00
    dayEndMin: 12 * 60,         // 12:00（共 5 遊戲小時 = 現實 5 分鐘）
    totalRealSec: 5 * 60,       // 現實 5 分鐘（1 分鐘 = 1 遊戲小時）
    firstCustomerDelayMs: 1500,
    customerIntervalMs: 15000,  // 結帳後固定 15 秒來下一位客人
    farewellDurationMs: 1800,
    minShelvedItems: 3,
    bagPrice: 2,
    wrapPrice: 10,
    wrapChance: 0.45,           // 禮物包裝基礎機率 45%
    bagThreshold: 0.80,         // 未觸發包裝且買 >=2 件時，35% 機率加購紙袋
    occupiedToken: '__OCCUPIED__'
  };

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
  const $ = (id) => document.getElementById(id);

  const el = {
    shopName: $('pos-shop-name'),
    clock: $('pos-clock'),
    btnBack: $('btn-pos-back'),
    btnEarlyClose: $('btn-early-close'),

    customerImg: $('customer-img'),
    speechBubble: $('speech-bubble'),
    speechText: $('speech-text'),
    speechHint: $('speech-hint'),
    counterExtras: $('counter-extras'),
    btnAddonBag: $('btn-addon-bag'),
    btnAddonWrap: $('btn-addon-wrap'),
    counterItemBtn: $('counter-item-btn'),
    counterItemImg: $('counter-item-img'),
    checkoutPanel: $('checkout-panel'),
    checkoutList: $('checkout-list'),
    checkoutTotal: $('checkout-total'),
    scanError: $('scan-error'),
    btnConfirmList: $('btn-confirm-list'),
    waitingBadge: $('waiting-badge'),

    registerView: $('register-view'),
    notePaid: $('note-paid'),
    noteDue: $('note-due'),
    changeError: $('change-error'),
    btnFinishCheckout: $('btn-finish-checkout'),
    btnClearPlate: $('btn-clear-plate'),
    plateBills: $('plate-bills'),
    plateCoins: $('plate-coins'),

    wrapView: $('wrap-view'),
    btnWrapAction: $('btn-wrap-action'),
    wrapOpenBox: $('wrap-open-box'),
    wrapDropZone: $('wrap-drop-zone'),
    wrapPackedItems: $('wrap-packed-items'),
    wrapClosedBox: $('wrap-closed-box'),
    wrapFlowerLayer: $('wrap-flower-layer'),
    wrapRibbonLayer: $('wrap-ribbon-layer'),
    wrapError: $('wrap-error'),
    wrapRequestPill: $('wrap-request-pill'),
    wrapPanelTitle: $('wrap-panel-title'),
    wrapItemsTray: $('wrap-items-tray'),
    wrapRibbonChoices: $('wrap-ribbon-choices'),
    wrapFlowerChoices: $('wrap-flower-choices'),

    modal: $('pos-modal'),
    modalTitle: $('pos-modal-title'),
    modalMsg: $('pos-modal-msg'),
    modalActions: $('pos-modal-actions')
  };

  const modalBoxEl = el.modal.querySelector('.pos-modal-box');
  const wrapChoiceBtns = document.querySelectorAll('.wrap-choice-btn');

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

      gain.gain.setValueAtTime(getSfxVolume() * 0.22, now);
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
  let moneyUidCounter = 0;

  let maxCustomersToday = 5;
  let servedCount = 0;
  let todayRevenue = 0;
  let hasWrappedToday = false;
  let customerQueue = [];

  let currentCustomer = null;
  let pendingItems = [];
  let scannedItems = [];
  let currentTotal = 0;
  let customerPaid = 0;
  let changeDue = 0;
  let plateMoney = [];
  let customerHadMistake = false;

  // 加購與包裝狀態
  let customerAddon = null;     // null | 'bag' | 'wrap'
  let addonScanned = false;
  let wrapSpec = null;          // { ribbon, flower }
  let wrapStep = 'pack';        // pack | ribbon | flower | done
  let unpackList = [];

  let phase = 'idle';           // idle | greeting | scanning | change | wrapping | farewell

  // ================================
  // 工具函式
  // ================================
  function ensureStats() {
    if (!state.stats || typeof state.stats !== 'object') {
      state.stats = {};
    }
    return state.stats;
  }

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
    const uniqueIds = [...new Set(state.shelf.filter((id) => id && id !== CONFIG.occupiedToken))];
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
    el.btnEarlyClose.hidden = false;
    el.waitingBadge.textContent = '架上商品已全部售完！可點擊右上角「提早結束」。';
    el.waitingBadge.hidden = false;
  }

  function formatClock(totalMin) {
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function showModal(title, message, buttons, { isPaper = false } = {}) {
    modalBoxEl.classList.toggle('is-paper', isPaper);
    el.modalTitle.textContent = title;
    el.modalMsg.textContent = message;
    el.modalActions.innerHTML = '';

    buttons.forEach((cfg) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn ${cfg.primary ? 'btn-primary' : 'btn-secondary'}`;
      btn.textContent = cfg.label;
      btn.addEventListener('click', () => {
        closeModal();
        if (cfg.onClick) cfg.onClick();
      });
      el.modalActions.appendChild(btn);
    });

    el.modal.classList.add('is-open');
    el.modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    el.modal.classList.remove('is-open');
    el.modal.setAttribute('aria-hidden', 'true');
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
    el.checkoutTotal.textContent = `總計：${currentTotal} G`;
  }

  function appendCheckoutRow(label, price) {
    const li = document.createElement('li');
    li.className = 'checkout-row';

    const nameSpan = document.createElement('span');
    nameSpan.textContent = label;

    const dotsSpan = document.createElement('span');
    dotsSpan.className = 'checkout-dots';

    const priceSpan = document.createElement('span');
    priceSpan.textContent = `${price} G`;

    li.append(nameSpan, dotsSpan, priceSpan);
    el.checkoutList.appendChild(li);
    el.checkoutList.scrollTop = el.checkoutList.scrollHeight;
  }

  // ================================
  // 初始化與開場檢查
  // ================================
  el.shopName.textContent = state.shopName || 'XXX';
  el.clock.textContent = formatClock(CONFIG.dayStartMin);

  if (getAvailableShelvedItems().length < CONFIG.minShelvedItems) {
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
    hasWrappedToday = false;

    const shelfCount = getAvailableShelvedItems().length;
    const minC = Math.min(8, Math.max(3, Math.floor(shelfCount * 0.6) + 1));
    const maxC = Math.min(8, Math.max(minC, shelfCount + 2));
    maxCustomersToday = Math.floor(Math.random() * (maxC - minC + 1)) + minC;

    customerQueue = shuffle(CUSTOMERS).slice(0, maxCustomersToday);

    clockTimer = setInterval(() => {
      if (!isDayRunning) return;
      elapsedSec += 1;
      const currentMin = Math.min(CONFIG.dayEndMin, CONFIG.dayStartMin + elapsedSec);
      el.clock.textContent = formatClock(currentMin);

      if (elapsedSec >= CONFIG.totalRealSec) {
        endBusinessDay('打烊時間到囉！今日營業結束。');
      }
    }, 1000);

    scheduleNextCustomer(CONFIG.firstCustomerDelayMs);
  }

  function scheduleNextCustomer(customDelayMs = CONFIG.customerIntervalMs) {
    if (!isDayRunning) return;

    if (getAvailableShelvedItems().length === 0) {
      showSoldOutState();
      return;
    }

    if (servedCount >= maxCustomersToday || customerQueue.length === 0) {
      el.btnEarlyClose.hidden = false;
      el.waitingBadge.textContent = '今日好像沒有客人了~ 結束營業吧!';
      el.waitingBadge.hidden = false;
      return;
    }

    el.waitingBadge.textContent = '正在等待下一位客人光臨…';
    el.waitingBadge.hidden = false;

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

    el.waitingBadge.hidden = true;
    currentCustomer = customerQueue.shift();
    customerHadMistake = false;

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

    if (pendingItems.length === 0) {
      showSoldOutState();
      return;
    }

    scannedItems = [];
    currentTotal = 0;
    el.scanError.textContent = '';

    // 45% 機率需要禮物包裝；若前兩位都沒遇到，第 3 位保底必出
    customerAddon = null;
    addonScanned = false;
    wrapSpec = null;

    const roll = Math.random();
    const forceWrap = !hasWrappedToday && servedCount >= 2;

    if (forceWrap || roll < CONFIG.wrapChance) {
      customerAddon = 'wrap';
      hasWrappedToday = true;
      wrapSpec = {
        ribbon: pickRandom(RIBBONS),
        flower: pickRandom(FLOWERS)
      };
    } else if (pendingItems.length >= 2 && roll < CONFIG.bagThreshold) {
      customerAddon = 'bag';
    }

    let greetingMsg = pickRandom(GREETINGS);
    if (customerAddon === 'bag') {
      greetingMsg += `\n對了，東西有點多，可以加購一個牛皮紙袋嗎？（+${CONFIG.bagPrice}G）`;
    } else if (customerAddon === 'wrap') {
      greetingMsg += `\n這份是要送人的，可以幫我用「${wrapSpec.ribbon.label}」搭配「${wrapSpec.flower.label}」包裝嗎？（+${CONFIG.wrapPrice}G）`;
    }

    el.customerImg.src = currentCustomer.img;
    el.customerImg.alt = currentCustomer.name;
    el.customerImg.style.transform = `translateX(-${currentCustomer.x}%) translateY(${currentCustomer.y}%) scale(${currentCustomer.scale})`;
    el.customerImg.hidden = false;

    el.checkoutPanel.hidden = true;
    el.counterItemBtn.hidden = true;
    el.counterExtras.hidden = true;

    phase = 'greeting';
    el.speechBubble.classList.remove('is-player');
    el.speechText.textContent = greetingMsg;
    el.speechHint.hidden = false;
    el.speechBubble.hidden = false;
  }

  el.speechBubble.addEventListener('click', () => {
    if (phase === 'greeting') {
      el.speechBubble.hidden = true;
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
    el.checkoutList.innerHTML = '';
    updateCheckoutTotal();
    el.scanError.textContent = '';
    el.checkoutPanel.hidden = false;
    el.counterExtras.hidden = false;

    showNextCounterItem();
  }

  function showNextCounterItem() {
    if (pendingItems.length > 0) {
      const next = pendingItems[0];
      el.counterItemImg.src = next.icon;
      el.counterItemImg.alt = next.name;
      el.counterItemBtn.hidden = false;
    } else {
      el.counterItemBtn.hidden = true;
    }
  }

  el.counterItemBtn.addEventListener('click', () => {
    if (phase !== 'scanning' || pendingItems.length === 0) return;

    playSfx(SFX_PATHS.beep);

    const item = pendingItems.shift();
    scannedItems.push(item);
    currentTotal += item.price;
    el.scanError.textContent = '';

    appendCheckoutRow(`${item.name} - x1`, item.price);
    updateCheckoutTotal();
    showNextCounterItem();
  });

  function handleAddonClick(type, label, price, notNeededMsg, alreadyAddedMsg) {
    if (phase !== 'scanning') return;

    if (customerAddon !== type) {
      customerHadMistake = true;
      el.scanError.textContent = notNeededMsg;
      return;
    }
    if (addonScanned) {
      customerHadMistake = true;
      el.scanError.textContent = alreadyAddedMsg;
      return;
    }

    playSfx(SFX_PATHS.beep);
    addonScanned = true;
    currentTotal += price;
    el.scanError.textContent = '';

    appendCheckoutRow(`${label} - x1`, price);
    updateCheckoutTotal();
  }

  el.btnAddonBag.addEventListener('click', () => {
    handleAddonClick(
      'bag',
      '牛皮紙袋',
      CONFIG.bagPrice,
      '客人好像不需要加購紙袋。',
      '已經加購過牛皮紙袋囉！'
    );
  });

  el.btnAddonWrap.addEventListener('click', () => {
    handleAddonClick(
      'wrap',
      '禮物包裝',
      CONFIG.wrapPrice,
      '客人好像不需要禮物包裝。',
      '已經加入禮物包裝服務囉！'
    );
  });

  el.btnConfirmList.addEventListener('click', () => {
    if (phase !== 'scanning') return;

    if (pendingItems.length > 0) {
      customerHadMistake = true;
      el.scanError.textContent = '還有商品在櫃檯桌上，再確認看看吧!';
      return;
    }
    if (customerAddon === 'bag' && !addonScanned) {
      customerHadMistake = true;
      el.scanError.textContent = '客人剛剛有說需要加購牛皮紙袋喔！';
      return;
    }
    if (customerAddon === 'wrap' && !addonScanned) {
      customerHadMistake = true;
      el.scanError.textContent = '客人剛剛有說需要禮物包裝服務喔！';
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

    el.notePaid.textContent = `${customerPaid} G`;
    el.noteDue.textContent = `${changeDue} G`;
    el.changeError.textContent = '';

    clearPlate();
    el.registerView.hidden = false;
  }

  function clearPlate() {
    plateMoney = [];
    el.plateBills.innerHTML = '';
    el.plateCoins.innerHTML = '';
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
      el.changeError.textContent = '';
    });
  });

  function addMoneyToPlate(value, type) {
    const uid = ++moneyUidCounter;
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
      el.plateBills.appendChild(img);
    } else {
      const left = 10 + Math.random() * 56;
      const top = 10 + Math.random() * 40;
      const rot = Math.random() * 360;
      img.style.left = `${left}%`;
      img.style.top = `${top}%`;
      img.style.transform = `rotate(${rot}deg)`;
      el.plateCoins.appendChild(img);
    }

    img.addEventListener('click', () => {
      plateMoney = plateMoney.filter((m) => m.uid !== uid);
      img.remove();
      el.changeError.textContent = '';
    });
  }

  el.btnClearPlate.addEventListener('click', () => {
    clearPlate();
    el.changeError.textContent = '';
  });

  el.btnFinishCheckout.addEventListener('click', () => {
    if (phase !== 'change') return;

    const currentSum = plateMoney.reduce((acc, m) => acc + m.value, 0);
    if (currentSum !== changeDue) {
      customerHadMistake = true;
      el.changeError.textContent = '好像不太正確喔！再確認看看吧。';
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
    if (customerAddon === 'bag') ledgerItems.push({ name: '牛皮紙袋', price: CONFIG.bagPrice });
    if (customerAddon === 'wrap') ledgerItems.push({ name: '禮物包裝', price: CONFIG.wrapPrice });

    if (!Array.isArray(state.ledger)) state.ledger = [];
    state.ledger.push({
      time: el.clock.textContent,
      customer: currentCustomer.name,
      items: ledgerItems,
      total: currentTotal
    });

    // 更新帳本統計數據
    const stats = ensureStats();
    stats.totalCustomers = (stats.totalCustomers || 0) + 1;
    stats.totalRevenue = (stats.totalRevenue || 0) + currentTotal;
    stats.maxSingleOrder = Math.max(stats.maxSingleOrder || 0, currentTotal);
    if (customerAddon === 'bag') stats.totalBags = (stats.totalBags || 0) + 1;
    if (customerAddon === 'wrap') stats.totalWraps = (stats.totalWraps || 0) + 1;

    RetailStore.saveState(state);

    el.registerView.hidden = true;
    el.checkoutPanel.hidden = true;
    el.counterExtras.hidden = true;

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

    el.wrapError.textContent = '';
    el.wrapRequestPill.innerHTML = `想要 <u>${wrapSpec.ribbon.label}</u> 搭配 <u>${wrapSpec.flower.label}</u>`;

    el.wrapOpenBox.hidden = false;
    el.wrapClosedBox.hidden = true;
    el.wrapClosedBox.classList.remove('is-closing');
    el.wrapPackedItems.innerHTML = '';
    el.wrapFlowerLayer.hidden = true;
    el.wrapFlowerLayer.src = '';
    el.wrapRibbonLayer.hidden = true;
    el.wrapRibbonLayer.src = '';
    delete el.wrapRibbonLayer.dataset.ribbon;

    el.wrapPanelTitle.textContent = '請將商品放入盒中：';
    el.wrapItemsTray.hidden = false;
    el.wrapRibbonChoices.hidden = true;
    el.wrapFlowerChoices.hidden = true;

    wrapChoiceBtns.forEach((b) => b.classList.remove('is-selected'));

    el.btnWrapAction.textContent = '確認包裝';
    el.btnWrapAction.disabled = true;

    renderUnpackTray();
    el.wrapView.hidden = false;
  }

  function renderUnpackTray() {
    el.wrapItemsTray.innerHTML = '';

    if (unpackList.length === 0) {
      const doneMsg = document.createElement('p');
      doneMsg.style.cssText = 'color:#7d624c;font-weight:800;';
      doneMsg.textContent = '商品已全部放進盒子裡囉！';
      el.wrapItemsTray.appendChild(doneMsg);
      el.btnWrapAction.disabled = false;
      return;
    }

    unpackList.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'wrap-drag-item';
      card.draggable = true;

      const img = document.createElement('img');
      img.src = item.icon;
      img.alt = item.name;

      const label = document.createElement('span');
      label.textContent = item.name;

      card.append(img, label);
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', item.uid);
      });
      card.addEventListener('click', () => packItemIntoBox(item.uid));

      el.wrapItemsTray.appendChild(card);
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

    const stackIndex = el.wrapPackedItems.children.length;
    const offsetX = (stackIndex % 2 === 0 ? -1 : 1) * stackIndex * 3;
    const offsetY = -stackIndex * 2;
    const rot = Math.random() * 14 - 7;

    img.style.zIndex = String(stackIndex + 1);
    img.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) rotate(${rot}deg)`;
    el.wrapPackedItems.appendChild(img);

    playSoftClick();
    el.wrapError.textContent = '';
    renderUnpackTray();
  }

  el.wrapDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (wrapStep === 'pack') el.wrapDropZone.classList.add('is-dragover');
  });

  el.wrapDropZone.addEventListener('dragleave', () => {
    el.wrapDropZone.classList.remove('is-dragover');
  });

  el.wrapDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    el.wrapDropZone.classList.remove('is-dragover');
    const uid = e.dataTransfer.getData('text/plain');
    if (uid) packItemIntoBox(uid);
  });

  el.btnWrapAction.addEventListener('click', () => {
    if (phase !== 'wrapping') return;

    if (wrapStep === 'pack') {
      if (unpackList.length > 0) {
        customerHadMistake = true;
        el.wrapError.textContent = '還有商品還沒放進禮物盒裡喔！';
        return;
      }

      wrapStep = 'ribbon';
      el.wrapError.textContent = '';
      playSfx(SFX_PATHS.paper, 1200);

      el.wrapOpenBox.hidden = true;
      el.wrapClosedBox.hidden = false;
      el.wrapClosedBox.classList.add('is-closing');

      el.wrapItemsTray.hidden = true;
      el.wrapPanelTitle.textContent = '選擇正確的緞帶：';
      el.wrapRibbonChoices.hidden = false;

      el.btnWrapAction.textContent = '包裝完成';
      el.btnWrapAction.disabled = true;
      return;
    }

    if (wrapStep === 'done') {
      playSoftClick();
      el.wrapView.hidden = true;
      showFarewell();
    }
  });

  // Step 3A：點選緞帶
  el.wrapRibbonChoices.querySelectorAll('.wrap-choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (wrapStep !== 'ribbon') return;
      if (btn.dataset.ribbon !== wrapSpec.ribbon.id) {
        customerHadMistake = true;
        el.wrapError.textContent = '客人想要的似乎不是這個款式喔！';
        return;
      }

      playSfx(SFX_PATHS.paper, 1200);
      el.wrapError.textContent = '';
      el.wrapRibbonLayer.src = wrapSpec.ribbon.img;
      el.wrapRibbonLayer.dataset.ribbon = wrapSpec.ribbon.id;
      el.wrapRibbonLayer.hidden = false;

      wrapStep = 'flower';
      el.wrapPanelTitle.textContent = '選擇正確的花束：';
      el.wrapRibbonChoices.hidden = true;
      el.wrapFlowerChoices.hidden = false;
    });
  });

  // Step 3B：點選花束（疊在盒子上、緞帶下）
  el.wrapFlowerChoices.querySelectorAll('.wrap-choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (wrapStep !== 'flower') return;
      if (btn.dataset.flower !== wrapSpec.flower.id) {
        customerHadMistake = true;
        el.wrapError.textContent = '客人想要的似乎不是這個款式喔！';
        return;
      }

      playSoftClick();
      el.wrapError.textContent = '';
      btn.classList.add('is-selected');
      el.wrapFlowerLayer.src = wrapSpec.flower.img;
      el.wrapFlowerLayer.hidden = false;

      wrapStep = 'done';
      el.btnWrapAction.disabled = false;
    });
  });

  // ================================
  // 送客與結束營業
  // ================================
  function showFarewell() {
    // 結算該位客人的零失誤連勝紀錄
    const stats = ensureStats();
    if (customerHadMistake) {
      stats.currentPerfectStreak = 0;
    } else {
      stats.currentPerfectStreak = (stats.currentPerfectStreak || 0) + 1;
      stats.bestPerfectStreak = Math.max(
        stats.bestPerfectStreak || 0,
        stats.currentPerfectStreak
      );
    }
    RetailStore.saveState(state);

    phase = 'farewell';
    el.speechBubble.classList.add('is-player');
    el.speechText.textContent = '謝謝光臨～歡迎下次再來！';
    el.speechHint.hidden = true;
    el.speechBubble.hidden = false;

    farewellTimer = setTimeout(() => {
      if (phase === 'farewell') finishCustomerVisit();
    }, CONFIG.farewellDurationMs);
  }

  function finishCustomerVisit() {
    clearTimeout(farewellTimer);
    farewellTimer = null;

    phase = 'idle';
    el.speechBubble.hidden = true;
    el.customerImg.hidden = true;
    el.counterItemBtn.hidden = true;
    el.counterExtras.hidden = true;

    if (getAvailableShelvedItems().length === 0) {
      el.btnEarlyClose.hidden = false;
    }

    scheduleNextCustomer(CONFIG.customerIntervalMs);
  }

  function endBusinessDay(reasonText) {
    isDayRunning = false;
    clearAllTimers();

    el.registerView.hidden = true;
    el.wrapView.hidden = true;

    // 結算今日營業天數、最高單日營收與每日 +1 EXP
    const stats = ensureStats();
    stats.daysOperated = (stats.daysOperated || 0) + 1;
    stats.maxDailyRevenue = Math.max(stats.maxDailyRevenue || 0, todayRevenue);
    state.exp = (state.exp || 0) + 1;
    RetailStore.saveState(state);

    showModal(
      '今日打烊',
      `${reasonText}\n\n今日接待客人：${servedCount} 位\n今日營業額：${todayRevenue} G\n經營經驗：+1 EXP`,
      [{ label: '回到店鋪大廳', primary: true, onClick: goToShop }],
      { isPaper: true }
    );
  }

  el.btnEarlyClose.addEventListener('click', () => {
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

  el.btnBack.addEventListener('click', () => {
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
