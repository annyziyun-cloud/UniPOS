// modules/theater/js/pos.js
document.addEventListener('DOMContentLoaded', () => {
  // ================================
  // DOM 參照集中管理
  // ================================
  const $ = (id) => document.getElementById(id);

  const el = {
    hudClock: $('hud-clock'),
    btnBack: $('btn-back'),
    toast: $('pos-toast'),

    phaseTicketing: $('phase-ticketing'),
    phaseKitchen: $('phase-kitchen'),
    transitionOverlay: $('transition-overlay'),

    // 第一階段：櫃檯售票
    guestSprite: $('guest-sprite'),
    deskScreenText: $('desk-screen-text'),
    waitingBadge: $('waiting-badge'),
    stepDialogue: $('step-dialogue'),
    dialogueText: $('dialogue-text'),
    stepDrama: $('step-drama'),
    dramaChoices: $('drama-choices'),
    stepTickets: $('step-tickets'),
    ticketDramaSub: $('ticket-drama-sub'),
    cntAdult: $('cnt-adult'),
    cntStudent: $('cnt-student'),
    cntConcession: $('cnt-concession'),
    stepSeats: $('step-seats'),
    seatsDramaName: $('seats-drama-name'),
    badgeAdult: $('badge-adult'),
    badgeStudent: $('badge-student'),
    badgeConcession: $('badge-concession'),
    seatsGrid: $('seats-grid'),
    stepFood: $('step-food'),
    foodAddonGrid: $('food-addon-grid'),
    stepReceipt: $('step-receipt'),
    receiptLines: $('receipt-lines'),
    receiptTotal: $('receipt-total'),
    receiptDramaBox: $('receipt-drama-box'),
    receiptSeatGrid: $('receipt-seat-grid'),
    btnStepConfirm: $('btn-step-confirm'),
    btnStepLabel: $('btn-step-label'),

    // 找零錢箱視角
    registerView: $('register-view'),
    notePaid: $('note-paid'),
    noteDue: $('note-due'),
    changeError: $('change-error'),
    plateBills: $('plate-bills'),
    plateCoins: $('plate-coins'),
    btnClearPlate: $('btn-clear-plate'),
    btnFinishCheckout: $('btn-finish-checkout'),

    // 第二階段：出餐檯
    orderTitle: $('order-title'),
    orderItems: $('order-items'),
    trayZone: $('tray-zone'),
    btnServe: $('btn-serve'),
    startOverlay: $('kitchen-start-overlay'),
    btnStartKitchen: $('btn-start-kitchen'),
    summaryOverlay: $('summary-overlay'),
    summaryDetails: $('summary-details'),
    btnFinishDay: $('btn-finish-day')
  };

  // ================================
  // 常數與素材對照
  // ================================
  const COUNTER_BASE = '../../assets/theater/counter/';
  const MONEY_BASE = '../../assets/store/money/';
  const AUDIO_BASE = '../../assets/audio/';
  const CUSTOMER_BASE = '../../assets/customer/';

  const PHASE1_DURATION_SEC = 240; // 10:00 ~ 14:00 (4 分鐘)
  const PHASE2_DURATION_SEC = 60;  // 14:00 ~ 15:00 (1 分鐘)
  const GUEST_INTERVAL_MS = 8000;  // 客人與客人之間間隔 8 秒
  const BASE_FOOD_RATE = 0.20;     // 餐點基礎加購率 20%（疊加劇目 foodRateBonus）
  const MAX_TRAY_ITEMS = 4;

  const MONEY_ICONS = {
    1:   `${MONEY_BASE}icon-1g.png`,
    5:   `${MONEY_BASE}icon-5g.png`,
    10:  `${MONEY_BASE}icon-10g.png`,
    50:  `${MONEY_BASE}icon-50g.png`,
    100: `${MONEY_BASE}icon-100g.png`
  };

  const CUSTOMERS = [
    { name: 'Clara',    img: `${CUSTOMER_BASE}Clara.png`,    defaultTicket: 'adult' },
    { name: 'Elysia',   img: `${CUSTOMER_BASE}Elysia.png`,   defaultTicket: 'adult' },
    { name: 'Morrigan', img: `${CUSTOMER_BASE}Morrigan.png`, defaultTicket: 'adult' },
    { name: 'Damon',    img: `${CUSTOMER_BASE}Damon.png`,    defaultTicket: 'student' },
    { name: 'Lyra',     img: `${CUSTOMER_BASE}Lyra.png`,     defaultTicket: 'student' },
    { name: 'Elio',     img: `${CUSTOMER_BASE}Elio.png`,     defaultTicket: 'concession' },
    { name: 'Soren',    img: `${CUSTOMER_BASE}Soren.png`,    defaultTicket: 'concession' },
    { name: 'Harvey',   img: `${CUSTOMER_BASE}Harvey.png`,   defaultTicket: 'concession' }
  ];

  // 預先載入所有客人立繪，避免首次登場時解碼閃爍
  CUSTOMERS.forEach((c) => {
    const preload = new Image();
    preload.src = c.img;
  });

  const TICKET_TYPES = ['adult', 'student', 'concession'];
  const TICKET_NAMES = { adult: '一般票', student: '學生票', concession: '優待票' };
  const TICKET_PRICES = { adult: 30, student: 20, concession: 15 };

  const ITEM_IMAGES = {
    popcorn_plain:   `${COUNTER_BASE}sfx-popcorn.png`,
    popcorn_caramel: `${COUNTER_BASE}sfx-crpopcorn.png`,
    popcorn_choco:   `${COUNTER_BASE}sfx-chocpopcorn.png`,
    cup_empty:       `${COUNTER_BASE}sfx-cup.png`,
    drink_black:     `${COUNTER_BASE}sfx-blacktea.png`,
    drink_green:     `${COUNTER_BASE}sfx-greentea.png`,
    drink_coffee:    `${COUNTER_BASE}sfx-coffee.png`,
    drink_milktea:   `${COUNTER_BASE}sfx-milktea.png`
  };

  const ITEM_META = {
    popcorn_plain:   { name: '原味爆米花',   price: 8,  category: 'popcorn' },
    popcorn_caramel: { name: '焦糖爆米花',   price: 12, category: 'popcorn' },
    popcorn_choco:   { name: '巧克力爆米花', price: 14, category: 'popcorn' },
    drink_black:     { name: '紅茶',         price: 8,  category: 'drink' },
    drink_green:     { name: '綠茶',         price: 10, category: 'drink' },
    drink_coffee:    { name: '咖啡',         price: 12, category: 'drink' },
    drink_milktea:   { name: '奶茶',         price: 15, category: 'drink' }
  };

  const DRINK_ACTION_MAP = {
    'drink-black':   'drink_black',
    'drink-green':   'drink_green',
    'drink-coffee':  'drink_coffee',
    'drink-milktea': 'drink_milktea'
  };

  const FOOD_GRID_ORDER = [
    'popcorn_plain', 'drink_black', 'drink_milktea',
    'popcorn_caramel', 'drink_green', null,
    'popcorn_choco', 'drink_coffee', null
  ];

  // 中性隨機開場台詞（依票數自動切換「我／我們」）
  const GREETING_TEMPLATES = [
    (tickets, drama, who) => `你好，${who}想買 ${tickets}，要看 ${drama}。`,
    (tickets, drama, who) => `打擾了，麻煩給${who} ${tickets}，場次是 ${drama}。`,
    (tickets, drama, who) => `你好，請問可以買 ${tickets} 嗎？${who}要看 ${drama}。`,
    (tickets, drama)      => `請問還有位子嗎？麻煩開 ${tickets}，要看 ${drama}。`,
    (tickets, drama)      => `聽說 ${drama} 很精彩，幫我拿 ${tickets} 吧。`,
    (tickets, drama, who) => `不好意思，${who}想要購買 ${tickets}，劇目是 ${drama}。`,
    (tickets, drama, who) => `今天想來看 ${drama}，麻煩幫${who}準備 ${tickets}。`,
    (tickets, drama, who) => `你好，請給${who} ${tickets}，看 ${drama} 這一場。`
  ];

  // ================================
  // 共用工具（隨機、洗牌、權重、時鐘、音效、提示）
  // ================================
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function shuffleArray(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // 基礎權重：1人 10%、2–4人 65%、5–6人 15%、7–8人 8%、9人 2%
  // 人氣加成改為「額外 +1 張票的機率」，避免大團體被乘法直接推爆到 9 張
  function rollTicketCount(maxBuy, drama) {
    const roll = Math.random();
    let count;
    if (roll < 0.10) {
      count = 1;
    } else if (roll < 0.75) {
      count = randInt(2, 4);
    } else if (roll < 0.90) {
      count = randInt(5, 6);
    } else if (roll < 0.98) {
      count = randInt(7, 8);
    } else {
      count = 9;
    }

    const popBonus = (drama && typeof drama.popularityBonus === 'number') ? drama.popularityBonus : 0;
    if (Math.random() < popBonus) {
      count += 1;
    }

    return Math.max(1, Math.min(count, maxBuy));
  }

  // 依劇目的 itemBonuses（類別或品項 ID）加權抽選餐點
  function pickWeightedMenu(makeable, itemBonuses = {}) {
    const weights = makeable.map((m) => {
      const catBonus = itemBonuses[m.category] || 0;
      const idBonus = itemBonuses[m.id] || 0;
      return Math.max(0.1, 1 + catBonus + idBonus);
    });

    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    let r = Math.random() * totalWeight;
    for (let i = 0; i < makeable.length; i++) {
      r -= weights[i];
      if (r <= 0) return makeable[i];
    }
    return makeable[makeable.length - 1];
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-visible'), 2200);
  }

  function updateClockUI(startHour, elapsedSec, durationSec) {
    const totalMinutes = startHour * 60 + Math.min(elapsedSec, durationSec);
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    el.hudClock.textContent = `${hh}:${mm}`;
    el.hudClock.classList.toggle('is-urgent', durationSec - elapsedSec <= 30);
  }

  // 精準控制起訖秒數播放音效
  function playSfxSegment(filename, startSec = 0, endSec = null) {
    try {
      const audio = new Audio(`${AUDIO_BASE}${filename}`);
      audio.volume = 0.85;

      const cleanup = () => {
        audio.removeEventListener('timeupdate', onTimeUpdate);
        audio.removeEventListener('ended', cleanup);
      };

      const onTimeUpdate = () => {
        if (endSec !== null && audio.currentTime >= endSec) {
          audio.pause();
          cleanup();
        }
      };

      if (endSec !== null) {
        audio.addEventListener('timeupdate', onTimeUpdate);
        audio.addEventListener('ended', cleanup);
      }

      const startPlayback = () => {
        if (startSec > 0) audio.currentTime = startSec;
        audio.play().catch(() => {});
      };

      if (startSec > 0 && audio.readyState < 1) {
        audio.addEventListener('loadedmetadata', startPlayback, { once: true });
        audio.load();
      } else {
        startPlayback();
      }
    } catch (_) {}
  }

  // ================================
  // 倒數 10 秒鈴聲（2 秒 × 5 次）與時間到音效
  // ================================
  const bellAudio = new Audio(`${AUDIO_BASE}sfx-bell1.mp3`);
  const timeUpAudio = new Audio(`${AUDIO_BASE}sfx-timeup.mp3`);
  bellAudio.preload = 'auto';
  timeUpAudio.preload = 'auto';
  bellAudio.volume = 0.85;
  timeUpAudio.volume = 0.9;

  let timeUpFallbackTimer = null;

  function stopCountdownSfx() {
    clearTimeout(timeUpFallbackTimer);
    timeUpFallbackTimer = null;
    [bellAudio, timeUpAudio].forEach((audio) => {
      try {
        audio.pause();
        audio.currentTime = 0;
        audio.onended = null;
      } catch (_) {}
    });
  }

  // 剩餘 10, 8, 6, 4, 2 秒時各播一次 2 秒鈴聲（共 5 次）
  function handleCountdownBell(remainingSec) {
    if (remainingSec <= 10 && remainingSec > 0 && remainingSec % 2 === 0) {
      try {
        bellAudio.pause();
        bellAudio.currentTime = 0;
        bellAudio.play().catch(() => {});
      } catch (_) {}
    }
  }

  // 播放一次 sfx-timeup.mp3，結束後執行回呼（附 2.5 秒防呆逾時）
  function playTimeUpThen(callback) {
    stopCountdownSfx();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timeUpFallbackTimer);
      timeUpFallbackTimer = null;
      timeUpAudio.onended = null;
      callback();
    };

    timeUpFallbackTimer = setTimeout(finish, 2500);
    timeUpAudio.onended = finish;

    try {
      timeUpAudio.currentTime = 0;
      const playPromise = timeUpAudio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(finish);
      }
    } catch (_) {
      finish();
    }
  }

  // 單次播放時間到音效（搭配轉場畫面同步出現）
  function playTimeUpOnce() {
    stopCountdownSfx();
    try {
      timeUpAudio.currentTime = 0;
      timeUpAudio.play().catch(() => {});
    } catch (_) {}
  }

  // 平滑切換立繪（等圖片解碼完成後才淡入，徹底消除閃爍）
  function showGuestSpriteSmoothly(customer) {
    const sprite = el.guestSprite;
    sprite.style.opacity = '0';
    sprite.className = `guest-sprite guest-${customer.name.toLowerCase()}`;
    sprite.onload = null;
    sprite.src = customer.img;

    const fadeIn = () => {
      requestAnimationFrame(() => {
        if (currentGuest && currentGuest.customer === customer) {
          sprite.style.opacity = '1';
        }
      });
    };

    if (typeof sprite.decode === 'function') {
      sprite.decode().then(fadeIn).catch(fadeIn);
    } else if (sprite.complete && sprite.naturalWidth > 0) {
      fadeIn();
    } else {
      sprite.onload = fadeIn;
    }
  }

  // ================================
  // 營業全域狀態
  // ================================
  const activeShows = TheaterStore.getActiveShows();
  if (activeShows.length === 0) {
    alert('尚未安排今日劇目，將返回劇院大廳！');
    window.location.href = './theater.html';
    return;
  }

  const workingInventory = { ...TheaterStore.getState().inventory };
  const occupiedByShow = Object.fromEntries(
    activeShows.map((s) => [s.drama.id, new Set()])
  );

  // 每日隨機 5~8 組客人，洗牌確保一天內不重複
  const totalGuestsToday = randInt(5, Math.min(8, CUSTOMERS.length));
  const todayCustomers = shuffleArray(CUSTOMERS).slice(0, totalGuestsToday);
  let guestIndex = 0;
  let currentGuest = null;
  let currentStep = 'intro'; // intro -> drama -> tickets -> seat_pref -> seats -> seat_ok -> food_ask -> food -> receipt -> change -> waiting

  let selDramaId = null;
  let selTickets = { adult: 0, student: 0, concession: 0 };
  let selSeats = [];
  let selFood = {};

  // 找零狀態
  let currentTotal = 0;
  let customerPaid = 0;
  let changeDue = 0;
  let plateMoney = [];
  let moneyUidCounter = 0;

  const dayStats = {
    guests: 0,
    ticketsSold: 0,
    adultTickets: 0,
    studentTickets: 0,
    concessionTickets: 0,
    popcornSold: 0,
    drinksSold: 0,
    ticketRevenue: 0,
    foodRevenue: 0
  };

  const pendingOrders = [];

  // 計時器與流程防重複鎖
  let phase1Elapsed = 0;
  let phase1Timer = null;
  let phase1TimeUp = false;
  let phase2Elapsed = 0;
  let phase2Timer = null;
  let guestDelayTimer = null;
  let transitionTimer = null;
  let isTransitioning = false;
  let isDayFinished = false;

  // ================================
  // 第一階段：時鐘與客人生成（10:00 - 14:00）
  // ================================
  function startPhase1Timer() {
    updateClockUI(10, phase1Elapsed, PHASE1_DURATION_SEC);
    phase1Timer = setInterval(() => {
      phase1Elapsed += 1;
      updateClockUI(10, phase1Elapsed, PHASE1_DURATION_SEC);

      const remaining = PHASE1_DURATION_SEC - phase1Elapsed;
      handleCountdownBell(remaining);

      if (remaining <= 0) {
        clearInterval(phase1Timer);
        stopCountdownSfx();
        phase1TimeUp = true;
        if (!currentGuest) triggerTransitionToKitchen();
      }
    }, 1000);
  }

  function getAvailableSeats(dramaId) {
    const occ = occupiedByShow[dramaId];
    const all = [];
    ['A', 'B', 'C', 'D'].forEach((row) => {
      for (let col = 1; col <= 6; col++) {
        const code = `${col}${row}`;
        if (!occ.has(code)) all.push(code);
      }
    });
    return all;
  }

  function hasConsecutiveRun(dramaId, count) {
    const occ = occupiedByShow[dramaId];
    for (const row of ['A', 'B', 'C', 'D']) {
      let run = 0;
      for (let col = 1; col <= 6; col++) {
        if (!occ.has(`${col}${row}`)) {
          run += 1;
          if (run >= count) return true;
        } else {
          run = 0;
        }
      }
    }
    return false;
  }

  function canMakeWithWorkingInv(menuId) {
    const menu = TheaterStore.getMenuById(menuId);
    if (!menu) return false;
    return Object.entries(menu.recipe).every(([supId, need]) => (workingInventory[supId] || 0) >= need);
  }

  function consumeWorkingInv(menuId) {
    const menu = TheaterStore.getMenuById(menuId);
    if (!menu) return;
    Object.entries(menu.recipe).forEach(([supId, need]) => {
      workingInventory[supId] = Math.max(0, (workingInventory[supId] || 0) - need);
    });
  }

  function generateNextGuest() {
    el.waitingBadge.hidden = true;

    const openShows = activeShows.filter((s) => getAvailableSeats(s.drama.id).length > 0);
    if (openShows.length === 0 || guestIndex >= totalGuestsToday || phase1TimeUp) {
      triggerTransitionToKitchen();
      return;
    }

    const customer = todayCustomers[guestIndex];
    guestIndex += 1;

    const { drama } = pickRandom(openShows);
    const availSeats = getAvailableSeats(drama.id);
    const maxBuy = Math.min(9, availSeats.length);
    const ticketTotal = rollTicketCount(maxBuy, drama);

    const wantTickets = { adult: 0, student: 0, concession: 0 };
    for (let i = 0; i < ticketTotal; i++) {
      const tType = Math.random() < 0.7 ? customer.defaultTicket : pickRandom(TICKET_TYPES);
      wantTickets[tType] += 1;
    }

    const prefCandidates = ['none'];
    if (ticketTotal >= 2 && ticketTotal <= 6 && hasConsecutiveRun(drama.id, ticketTotal)) {
      prefCandidates.push('consecutive', 'consecutive');
    }
    const frontCount = availSeats.filter((c) => c.endsWith('A') || c.endsWith('B')).length;
    const backCount = availSeats.filter((c) => c.endsWith('C') || c.endsWith('D')).length;
    if (frontCount >= ticketTotal) prefCandidates.push('front');
    if (backCount >= ticketTotal) prefCandidates.push('back');
    const seatPref = pickRandom(prefCandidates);

    // 餐點加購：基礎 20% + 劇目 foodRateBonus，並依 itemBonuses 加權挑選品項
    const wantFood = {};
    const foodChance = Math.min(1, BASE_FOOD_RATE + (drama.foodRateBonus || 0));
    if (Math.random() < foodChance) {
      const minFood = ticketTotal >= 2 ? 2 : 1;
      const maxFood = Math.min(8, Math.max(2, ticketTotal));
      const desiredCount = randInt(minFood, maxFood);

      for (let i = 0; i < desiredCount; i++) {
        const makeable = TheaterStore.MENU_ITEMS.filter((m) => canMakeWithWorkingInv(m.id));
        if (makeable.length === 0) break;
        const picked = pickWeightedMenu(makeable, drama.itemBonuses);
        wantFood[picked.id] = (wantFood[picked.id] || 0) + 1;
        consumeWorkingInv(picked.id);
      }
    }

    const who = ticketTotal > 1 ? '我們' : '我';
    const ticketsHtml = formatTicketList(wantTickets);
    const dramaHtml = `<span class="key-info">${drama.title}</span>`;
    const introText = pickRandom(GREETING_TEMPLATES)(ticketsHtml, dramaHtml, who);

    currentGuest = {
      guestNo: guestIndex,
      customer,
      drama,
      wantTickets,
      ticketTotal,
      seatPref,
      wantFood,
      hasFood: Object.keys(wantFood).length > 0,
      who,
      introText
    };

    selDramaId = null;
    selTickets = { adult: 0, student: 0, concession: 0 };
    selSeats = [];
    selFood = Object.fromEntries(TheaterStore.MENU_ITEMS.map((m) => [m.id, 0]));

    showGuestSpriteSmoothly(customer);
    el.deskScreenText.textContent = '...';
    el.btnStepConfirm.hidden = false;
    setStep('intro');
  }

  // ================================
  // 步驟切換與畫面渲染
  // ================================
  const stepPanels = [
    el.stepDialogue,
    el.stepDrama,
    el.stepTickets,
    el.stepSeats,
    el.stepFood,
    el.stepReceipt
  ];

  function hideAllSteps() {
    stepPanels.forEach((panel) => { panel.hidden = true; });
  }

  function formatTicketList(tObj) {
    return Object.entries(tObj)
      .filter(([, q]) => q > 0)
      .map(([k, q]) => `<span class="key-info">${q}張${TICKET_NAMES[k]}</span>`)
      .join('、');
  }

  function formatFoodList(fObj) {
    return Object.entries(fObj)
      .filter(([, q]) => q > 0)
      .map(([id, q]) => {
        const meta = ITEM_META[id];
        const unit = meta.category === 'popcorn' ? '份' : '杯';
        return `<span class="key-info">${q}${unit}${meta.name}</span>`;
      })
      .join('、');
  }

  function setStep(step) {
    currentStep = step;
    hideAllSteps();
    el.btnStepLabel.textContent = step === 'receipt' ? '結帳' : '確認';

    const who = currentGuest ? currentGuest.who : '我們';

    switch (step) {
      case 'intro':
        el.stepDialogue.hidden = false;
        el.dialogueText.innerHTML = currentGuest.introText;
        break;
      case 'drama':
        el.stepDrama.hidden = false;
        renderDramaChoices();
        break;
      case 'tickets': {
        el.stepTickets.hidden = false;
        const d = TheaterStore.getDramaById(selDramaId);
        el.ticketDramaSub.textContent = `（劇目：${d ? d.title : ''}）`;
        updateTicketCountUI();
        break;
      }
      case 'seat_pref': {
        el.stepDialogue.hidden = false;
        const prefMsg = {
          consecutive: `${who}的位置想要 <span class="key-info">連在一起</span>。`,
          front: `${who}想坐 <span class="key-info">前兩排（A、B 排）</span>，比較看得清楚！`,
          back: `${who}想坐 <span class="key-info">後兩排（C、D 排）</span>，視野比較好。`,
          none: `座位沒有特別要求，幫${who}安排就可以了。`
        };
        el.dialogueText.innerHTML = prefMsg[currentGuest.seatPref];
        break;
      }
      case 'seats':
        el.stepSeats.hidden = false;
        renderSeatsGrid();
        break;
      case 'seat_ok':
        el.stepDialogue.hidden = false;
        el.dialogueText.innerHTML = `太好了！這是${who}想要的位置。`;
        break;
      case 'food_ask':
        el.stepDialogue.hidden = false;
        el.dialogueText.innerHTML = `${who}想加購 ${formatFoodList(currentGuest.wantFood)}。`;
        break;
      case 'food':
        el.stepFood.hidden = false;
        renderFoodAddonGrid();
        break;
      case 'receipt':
        el.stepReceipt.hidden = false;
        renderReceipt();
        break;
    }
  }

  function renderDramaChoices() {
    el.dramaChoices.innerHTML = '';
    activeShows.forEach(({ drama }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `drama-choice-btn${selDramaId === drama.id ? ' is-selected' : ''}`;
      btn.innerHTML = `<img src="${drama.poster}" alt="${drama.title}" />`;
      btn.addEventListener('click', () => {
        selDramaId = drama.id;
        renderDramaChoices();
      });
      el.dramaChoices.appendChild(btn);
    });
  }

  function updateTicketCountUI() {
    el.cntAdult.textContent = selTickets.adult;
    el.cntStudent.textContent = selTickets.student;
    el.cntConcession.textContent = selTickets.concession;
  }

  function renderSeatsGrid() {
    const drama = TheaterStore.getDramaById(selDramaId);
    el.seatsDramaName.textContent = drama ? drama.title : '';
    el.badgeAdult.textContent = selTickets.adult;
    el.badgeStudent.textContent = selTickets.student;
    el.badgeConcession.textContent = selTickets.concession;

    const occ = occupiedByShow[selDramaId];
    el.seatsGrid.innerHTML = '';

    ['A', 'B', 'C', 'D'].forEach((row) => {
      for (let col = 1; col <= 6; col++) {
        const code = `${col}${row}`;
        const isOcc = occ.has(code);
        const isSel = selSeats.includes(code);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `seat-btn${isOcc ? ' is-occupied' : ''}${isSel ? ' is-selected' : ''}`;
        btn.textContent = code;
        btn.disabled = isOcc;

        btn.addEventListener('click', () => {
          if (selSeats.includes(code)) {
            selSeats = selSeats.filter((c) => c !== code);
          } else {
            if (selSeats.length >= currentGuest.ticketTotal) {
              showToast(`已選滿 ${currentGuest.ticketTotal} 個座位！`);
              return;
            }
            selSeats.push(code);
          }
          renderSeatsGrid();
        });
        el.seatsGrid.appendChild(btn);
      }
    });
  }

  function validateSeatPref() {
    if (selSeats.length !== currentGuest.ticketTotal) {
      showToast(`請選擇剛好 ${currentGuest.ticketTotal} 個座位！`);
      return false;
    }

    const pref = currentGuest.seatPref;
    if (pref === 'front' && !selSeats.every((c) => c.endsWith('A') || c.endsWith('B'))) {
      showToast('座位不符合需求，再聽一次客人的要求吧！');
      setStep('seat_pref');
      return false;
    }
    if (pref === 'back' && !selSeats.every((c) => c.endsWith('C') || c.endsWith('D'))) {
      showToast('座位不符合需求，再聽一次客人的要求吧！');
      setStep('seat_pref');
      return false;
    }
    if (pref === 'consecutive') {
      const rows = new Set(selSeats.map((c) => c.slice(-1)));
      const cols = selSeats.map((c) => parseInt(c, 10)).sort((a, b) => a - b);
      const isContiguous = rows.size === 1 && cols.every((c, i) => i === 0 || c === cols[i - 1] + 1);
      if (!isContiguous) {
        showToast('座位沒有連在一起喔，再聽一次客人的要求吧！');
        setStep('seat_pref');
        return false;
      }
    }
    return true;
  }

  function renderFoodAddonGrid() {
    el.foodAddonGrid.innerHTML = '';
    FOOD_GRID_ORDER.forEach((menuId) => {
      if (!menuId) {
        el.foodAddonGrid.appendChild(document.createElement('div'));
        return;
      }
      const qty = selFood[menuId] || 0;
      const box = document.createElement('div');
      box.className = `food-addon-item${qty > 0 ? ' is-active' : ''}`;
      box.innerHTML = `
        <img src="${ITEM_IMAGES[menuId]}" alt="${ITEM_META[menuId].name}" />
        <div class="food-addon-name">${ITEM_META[menuId].name}</div>
        <div class="food-stepper">
          <button type="button" data-dec="${menuId}" ${qty <= 0 ? 'disabled' : ''}>-</button>
          <span>${qty}</span>
          <button type="button" data-inc="${menuId}">+</button>
        </div>
      `;
      box.querySelector('[data-dec]').addEventListener('click', () => {
        if (selFood[menuId] > 0) { selFood[menuId] -= 1; renderFoodAddonGrid(); }
      });
      box.querySelector('[data-inc]').addEventListener('click', () => {
        selFood[menuId] += 1;
        renderFoodAddonGrid();
      });
      el.foodAddonGrid.appendChild(box);
    });
  }

  function renderReceipt() {
    const lines = [];
    let total = 0;

    TICKET_TYPES.forEach((k) => {
      const q = selTickets[k];
      if (q <= 0) return;
      const sub = q * TICKET_PRICES[k];
      total += sub;
      lines.push(`<div class="receipt-line"><span>${TICKET_NAMES[k]} ×${q}</span><span>${sub} G</span></div>`);
    });

    Object.entries(selFood).forEach(([id, q]) => {
      if (q <= 0) return;
      const sub = q * ITEM_META[id].price;
      total += sub;
      lines.push(`<div class="receipt-line"><span>${ITEM_META[id].name} ×${q}</span><span>${sub} G</span></div>`);
    });

    currentTotal = total;
    el.receiptLines.innerHTML = lines.join('');
    el.receiptTotal.textContent = `${total} G`;
    el.deskScreenText.textContent = `${total} G`;
    el.receiptDramaBox.textContent = currentGuest.drama.title;

    el.receiptSeatGrid.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('div');
      if (selSeats[i]) {
        cell.className = 'receipt-seat-cell';
        cell.textContent = selSeats[i];
      } else {
        cell.className = 'receipt-seat-cell is-empty';
      }
      el.receiptSeatGrid.appendChild(cell);
    }
  }

  // ================================
  // 確認按鈕推進流程（失誤自動跳回對話框）
  // ================================
  function handleStepAdvance() {
    if (!currentGuest) return;

    switch (currentStep) {
      case 'intro':
        setStep('drama');
        break;
      case 'drama':
        if (!selDramaId) {
          showToast('請先選擇劇目場次！');
          return;
        }
        if (selDramaId !== currentGuest.drama.id) {
          showToast('劇目好像選錯了，再確認一次客人的需求吧！');
          setStep('intro');
          return;
        }
        setStep('tickets');
        break;
      case 'tickets': {
        const w = currentGuest.wantTickets;
        const ok = TICKET_TYPES.every((k) => selTickets[k] === w[k]);
        if (!ok) {
          showToast('票種或張數好像不太對，再確認一次客人的需求吧！');
          setStep('intro');
          return;
        }
        setStep('seat_pref');
        break;
      }
      case 'seat_pref':
        setStep('seats');
        break;
      case 'seats':
        if (!validateSeatPref()) return;
        setStep('seat_ok');
        break;
      case 'seat_ok':
        setStep(currentGuest.hasFood ? 'food_ask' : 'receipt');
        break;
      case 'food_ask':
        setStep('food');
        break;
      case 'food': {
        const match = TheaterStore.MENU_ITEMS.every(
          (m) => (selFood[m.id] || 0) === (currentGuest.wantFood[m.id] || 0)
        );
        if (!match) {
          showToast('加購餐點好像不太對，再確認一次客人的需求吧！');
          setStep('food_ask');
          return;
        }
        setStep('receipt');
        break;
      }
      case 'receipt':
        enterChangePhase();
        break;
    }
  }

  // ================================
  // 找零階段（錢箱與金色小碟子）
  // ================================
  function calculateCustomerPayment(total) {
    if (window.UniPosUtils && typeof UniPosUtils.calculateCustomerPayment === 'function') {
      return UniPosUtils.calculateCustomerPayment(total);
    }
    return Math.ceil(total / 100) * 100;
  }

  function enterChangePhase() {
    currentStep = 'change';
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
      if (currentStep !== 'change') return;

      const value = Number(slotBtn.dataset.value);
      const type = slotBtn.dataset.type;

      // 紙鈔播前 2 秒（0 -> 2），硬幣播完整
      if (type === 'bill') {
        playSfxSegment('sfx-paper.mp3', 0, 2);
      } else {
        playSfxSegment('sfx-coin.mp3', 0, null);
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
      img.style.left = `${6 + Math.random() * 22}%`;
      img.style.top = `${6 + Math.random() * 18}%`;
      img.style.transform = `rotate(${Math.random() * 12 - 6}deg)`;
      el.plateBills.appendChild(img);
    } else {
      img.style.left = `${10 + Math.random() * 56}%`;
      img.style.top = `${10 + Math.random() * 40}%`;
      img.style.transform = `rotate(${Math.random() * 360}deg)`;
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
    if (currentStep !== 'change') return;

    const currentSum = plateMoney.reduce((acc, m) => acc + m.value, 0);
    if (currentSum !== changeDue) {
      el.changeError.textContent = '好像不太正確喔！再確認看看吧。';
      return;
    }

    // 1. 鎖定座位
    selSeats.forEach((code) => occupiedByShow[selDramaId].add(code));

    // 2. 紀錄統計與票券收入
    const ticketRev = TICKET_TYPES.reduce((sum, k) => sum + selTickets[k] * TICKET_PRICES[k], 0);
    dayStats.guests += 1;
    dayStats.ticketsSold += currentGuest.ticketTotal;
    dayStats.adultTickets += selTickets.adult;
    dayStats.studentTickets += selTickets.student;
    dayStats.concessionTickets += selTickets.concession;
    dayStats.ticketRevenue += ticketRev;

    // 3. 若有加購餐點，扣除實際庫存並排入出餐檯
    if (currentGuest.hasFood) {
      Object.entries(currentGuest.wantFood).forEach(([menuId, qty]) => {
        TheaterStore.consumeMenuItem(menuId, qty);
      });
      pendingOrders.push({
        guestLabel: `第 ${currentGuest.guestNo} 組`,
        items: { ...currentGuest.wantFood },
        remaining: { ...currentGuest.wantFood }
      });
    }

    currentStep = 'waiting';
    el.registerView.hidden = true;
    hideAllSteps();
    el.btnStepConfirm.hidden = true;
    el.guestSprite.style.opacity = '0';
    currentGuest = null;

    // 判斷是否還有下一組客人（未達組數上限、未超時、且還有場次有空位）
    const hasOpenShow = activeShows.some((s) => getAvailableSeats(s.drama.id).length > 0);
    const hasMoreGuests = guestIndex < totalGuestsToday && !phase1TimeUp && hasOpenShow;
    el.waitingBadge.hidden = !hasMoreGuests;

    showToast('結帳完成！');
    clearTimeout(guestDelayTimer);
    guestDelayTimer = setTimeout(
      () => generateNextGuest(),
      hasMoreGuests ? GUEST_INTERVAL_MS : 800
    );
  });

  // ================================
  // 轉場：14:00 切換至第二階段出餐檯
  // ================================
  function triggerTransitionToKitchen() {
    if (isTransitioning || isDayFinished) return;
    isTransitioning = true;

    stopCountdownSfx();
    clearInterval(phase1Timer);
    clearTimeout(guestDelayTimer);
    el.waitingBadge.hidden = true;

    // 若今日無人點餐，播完音效後直接進入打烊結算
    if (pendingOrders.length === 0) {
      playTimeUpThen(() => finishFullDay(0, 0));
      return;
    }

    // 顯示「14:00 鈴聲響起，前往備餐。」並同步播放一次 sfx-timeup.mp3
    el.transitionOverlay.classList.add('is-open');
    el.transitionOverlay.setAttribute('aria-hidden', 'false');
    playTimeUpOnce();

    transitionTimer = setTimeout(() => {
      el.transitionOverlay.classList.remove('is-open');
      el.transitionOverlay.setAttribute('aria-hidden', 'true');

      el.phaseTicketing.classList.remove('is-active');
      el.phaseKitchen.classList.add('is-active');
      el.hudClock.textContent = '14:00';
      el.hudClock.classList.remove('is-urgent');

      el.startOverlay.classList.add('is-open');
      el.startOverlay.setAttribute('aria-hidden', 'false');
    }, 3000);
  }

  // ================================
  // 第二階段：出餐檯（14:00 - 15:00）
  // ================================
  let currentOrderIdx = 0;
  let trayItems = [];
  let uidCounter = 1;
  let isKitchenRunning = false;

  function startKitchenTimer() {
    if (isKitchenRunning) return;
    isKitchenRunning = true;
    el.startOverlay.classList.remove('is-open');
    el.startOverlay.setAttribute('aria-hidden', 'true');

    renderOrderBanner();
    updateClockUI(14, phase2Elapsed, PHASE2_DURATION_SEC);

    phase2Timer = setInterval(() => {
      phase2Elapsed += 1;
      updateClockUI(14, phase2Elapsed, PHASE2_DURATION_SEC);

      const remaining = PHASE2_DURATION_SEC - phase2Elapsed;
      handleCountdownBell(remaining);

      if (remaining <= 0) {
        clearInterval(phase2Timer);
        isKitchenRunning = false;
        playTimeUpThen(() => finishKitchenPhase());
      }
    }, 1000);
  }

  function renderOrderBanner() {
    const order = pendingOrders[currentOrderIdx];
    if (!order) {
      el.orderTitle.textContent = '所有餐點皆已完成！';
      el.orderItems.innerHTML = '';
      return;
    }

    const leftCount = pendingOrders.length - currentOrderIdx;
    el.orderTitle.textContent = `${order.guestLabel} 點餐單（剩餘 ${leftCount} 筆）`;

    el.orderItems.innerHTML = '';
    Object.entries(order.items).forEach(([itemId, totalQty]) => {
      const remQty = order.remaining[itemId] || 0;
      const meta = ITEM_META[itemId];
      if (!meta) return;

      const span = document.createElement('span');
      span.className = `order-item-chip${remQty <= 0 ? ' is-done' : ''}`;
      span.textContent = remQty <= 0 ? `${meta.name} ×${totalQty} ✓` : `${meta.name} ×${remQty}`;
      el.orderItems.appendChild(span);
    });
  }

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
      drinkSlots: [{ left: 74, bottom: 13, z: 25 }]
    };
  }

  function renderTray() {
    el.trayZone.innerHTML = '';
    const popcorns = trayItems.filter((item) => item.category === 'popcorn');
    const drinks = trayItems.filter((item) => item.category === 'drink');
    const { popcornSlots, drinkSlots } = getSlotPositions(popcorns.length, drinks.length);

    popcorns.forEach((item, idx) => {
      const pos = popcornSlots[idx];
      if (pos) el.trayZone.appendChild(createTrayItemEl(item, pos));
    });
    drinks.forEach((item, idx) => {
      const pos = drinkSlots[idx];
      if (pos) el.trayZone.appendChild(createTrayItemEl(item, pos));
    });
  }

  function createTrayItemEl(item, pos) {
    const wrap = document.createElement('div');
    wrap.className = `tray-item type-${item.category} item-${item.id}`;
    wrap.style.left = `${pos.left}%`;
    wrap.style.bottom = `${pos.bottom}%`;
    wrap.style.zIndex = pos.z;
    wrap.innerHTML = `<img src="${ITEM_IMAGES[item.id]}" alt="${item.id}" />`;
    wrap.addEventListener('click', () => {
      if (!isKitchenRunning) return;
      trayItems = trayItems.filter((t) => t.uid !== item.uid);
      renderTray();
    });
    return wrap;
  }

  function handleCounterAction(action) {
    if (!isKitchenRunning) return;

    if (action === 'popcorn') {
      if (trayItems.length >= MAX_TRAY_ITEMS) { showToast('出餐盤已滿（最多 4 份）！'); return; }
      playSfxSegment('sfx-pouringpopcorn.mp3', 0, 2);
      trayItems.push({ uid: uidCounter++, category: 'popcorn', id: 'popcorn_plain' });
      renderTray();
      return;
    }

    if (action === 'syrup-caramel' || action === 'syrup-choco') {
      const popcorns = trayItems.filter((t) => t.category === 'popcorn');
      if (popcorns.length === 0) { showToast('請先點擊爆米花機取得原味爆米花！'); return; }
      playSfxSegment('sfx-bottle.mp3', 0, null);
      const targetId = action === 'syrup-caramel' ? 'popcorn_caramel' : 'popcorn_choco';
      const plainTarget = [...popcorns].reverse().find((t) => t.id === 'popcorn_plain');
      (plainTarget || popcorns[popcorns.length - 1]).id = targetId;
      renderTray();
      return;
    }

    if (action === 'cup') {
      if (trayItems.length >= MAX_TRAY_ITEMS) { showToast('出餐盤已滿（最多 4 份）！'); return; }
      trayItems.push({ uid: uidCounter++, category: 'drink', id: 'cup_empty' });
      renderTray();
      return;
    }

    if (DRINK_ACTION_MAP[action]) {
      const emptyCup = trayItems.find((t) => t.id === 'cup_empty');
      if (!emptyCup) { showToast('請先點擊右側紙杯取得空飲料杯！'); return; }
      playSfxSegment('sfx-fillingwater.mp3', 1, 3);
      emptyCup.id = DRINK_ACTION_MAP[action];
      renderTray();
    }
  }

  function handleServe() {
    if (!isKitchenRunning) return;
    const order = pendingOrders[currentOrderIdx];
    if (!order) return;

    if (trayItems.length === 0) { showToast('托盤上目前沒有餐點！'); return; }
    if (trayItems.some((t) => t.id === 'cup_empty')) { showToast('好像不太正確，請再確認看看。'); return; }

    const trayCounts = {};
    trayItems.forEach((t) => { trayCounts[t.id] = (trayCounts[t.id] || 0) + 1; });

    const isValidBatch = Object.entries(trayCounts).every(
      ([itemId, qty]) => (order.remaining[itemId] || 0) >= qty
    );
    if (!isValidBatch) { showToast('好像不太正確，請再確認看看。'); return; }

    Object.entries(trayCounts).forEach(([itemId, qty]) => {
      order.remaining[itemId] -= qty;
      const meta = ITEM_META[itemId];
      if (meta) {
        dayStats.foodRevenue += meta.price * qty;
        if (meta.category === 'popcorn') dayStats.popcornSold += qty;
        else dayStats.drinksSold += qty;
      }
    });

    trayItems = [];
    renderTray();

    if (Object.values(order.remaining).every((q) => q <= 0)) {
      currentOrderIdx += 1;
      showToast('出餐完成！');
    } else {
      showToast('已送出這批餐點，請繼續完成剩餘品項！');
    }

    renderOrderBanner();
    if (currentOrderIdx >= pendingOrders.length) {
      isKitchenRunning = false;
      clearInterval(phase2Timer);
      playTimeUpThen(() => finishKitchenPhase());
    }
  }

  function finishKitchenPhase() {
    stopCountdownSfx();
    isKitchenRunning = false;
    clearInterval(phase2Timer);

    const unfinished = pendingOrders.slice(currentOrderIdx);
    const penaltyTotal = unfinished.reduce((total, order) => {
      const orderPrice = Object.entries(order.items).reduce(
        (sum, [itemId, qty]) => sum + (ITEM_META[itemId] ? ITEM_META[itemId].price * qty : 0),
        0
      );
      return total + Math.round(orderPrice * 1.2);
    }, 0);

    finishFullDay(unfinished.length, penaltyTotal);
  }

  // ================================
  // 每日打烊結算與寫入存檔（統一由 TheaterStore.finishDay 處理）
  // ================================
  function finishFullDay(unfinishedCount, penaltyTotal) {
    if (isDayFinished) return;
    isDayFinished = true;

    stopCountdownSfx();
    clearInterval(phase1Timer);
    clearInterval(phase2Timer);

    const netTotal = dayStats.ticketRevenue + dayStats.foodRevenue - penaltyTotal;
    const soldOutCountToday = Object.values(occupiedByShow).filter((set) => set.size >= 24).length;

    TheaterStore.finishDay({
      ...dayStats,
      penaltyTotal,
      netTotal,
      soldOutShows: soldOutCountToday,
      isPerfectKitchen: unfinishedCount === 0,
      expGain: 1
    });

    let html = `
      <div class="summary-row"><span>今日接待組數</span><span>${dayStats.guests} 組</span></div>
      <div class="summary-row"><span>售出票券總數</span><span>${dayStats.ticketsSold} 張</span></div>
      <div class="summary-row"><span>門票收入</span><span>+${dayStats.ticketRevenue} G</span></div>
      <div class="summary-row"><span>餐飲收入</span><span>+${dayStats.foodRevenue} G</span></div>
    `;
    if (unfinishedCount > 0) {
      html += `
        <div class="summary-row is-penalty">
          <span>今日未完成出餐(${unfinishedCount}筆)，扣除費用</span>
          <span>-${penaltyTotal} G</span>
        </div>
      `;
    }
    html += `
      <hr style="border:none;border-top:1.5px dashed #bfa586;margin:10px 0;" />
      <div class="summary-row"><span>今日淨收入</span><span>${netTotal >= 0 ? '+' : ''}${netTotal} G</span></div>
    `;

    el.summaryDetails.innerHTML = html;
    el.summaryOverlay.classList.add('is-open');
    el.summaryOverlay.setAttribute('aria-hidden', 'false');
  }

  // ================================
  // 事件綁定與啟動
  // ================================
  el.stepDialogue.addEventListener('click', handleStepAdvance);
  el.btnStepConfirm.addEventListener('click', handleStepAdvance);

  document.querySelectorAll('.ticket-card-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selTickets[btn.dataset.ticket] += 1;
      updateTicketCountUI();
    });
  });

  document.querySelectorAll('.ticket-count-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.ticketDec;
      if (selTickets[t] > 0) {
        selTickets[t] -= 1;
        updateTicketCountUI();
      }
    });
  });

  document.querySelectorAll('.counter-obj').forEach((btn) => {
    btn.addEventListener('click', () => handleCounterAction(btn.dataset.action));
  });

  el.btnStartKitchen.addEventListener('click', startKitchenTimer);
  el.btnServe.addEventListener('click', handleServe);

  function goBackToLobby() {
    stopCountdownSfx();
    clearInterval(phase1Timer);
    clearInterval(phase2Timer);
    clearTimeout(guestDelayTimer);
    clearTimeout(transitionTimer);
    if (window.UniTransition && typeof UniTransition.navigateTo === 'function') {
      UniTransition.navigateTo('./theater.html', { keepBgm: false });
    } else {
      window.location.href = './theater.html';
    }
  }

  el.btnBack.addEventListener('click', goBackToLobby);
  el.btnFinishDay.addEventListener('click', goBackToLobby);

  startPhase1Timer();
  generateNextGuest();
});
