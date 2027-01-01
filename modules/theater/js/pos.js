// modules/theater/js/pos.js
document.addEventListener('DOMContentLoaded', () => {
  // ================================
  // DOM 參照
  // ================================
  const hudGuestEl = document.getElementById('hud-guest');
  const hudClockEl = document.getElementById('hud-clock');
  const btnBack = document.getElementById('btn-back');
  const toastEl = document.getElementById('pos-toast');

  const phaseTicketing = document.getElementById('phase-ticketing');
  const phaseKitchen = document.getElementById('phase-kitchen');
  const transitionOverlay = document.getElementById('transition-overlay');

  // 第一階段 DOM
  const guestSpriteEl = document.getElementById('guest-sprite');
  const deskScreenText = document.getElementById('desk-screen-text');
  const stepDialogue = document.getElementById('step-dialogue');
  const dialogueTextEl = document.getElementById('dialogue-text');
  const stepDrama = document.getElementById('step-drama');
  const dramaChoicesEl = document.getElementById('drama-choices');
  const stepTickets = document.getElementById('step-tickets');
  const ticketDramaSubEl = document.getElementById('ticket-drama-sub');
  const stepSeats = document.getElementById('step-seats');
  const seatsDramaNameEl = document.getElementById('seats-drama-name');
  const seatsGridEl = document.getElementById('seats-grid');
  const stepFood = document.getElementById('step-food');
  const foodAddonGridEl = document.getElementById('food-addon-grid');
  const stepReceipt = document.getElementById('step-receipt');
  const receiptLinesEl = document.getElementById('receipt-lines');
  const receiptTotalEl = document.getElementById('receipt-total');
  const receiptDramaBoxEl = document.getElementById('receipt-drama-box');
  const receiptSeatGridEl = document.getElementById('receipt-seat-grid');
  const btnStepConfirm = document.getElementById('btn-step-confirm');
  const btnStepLabel = document.getElementById('btn-step-label');

  // 找零覆蓋層 DOM
  const checkoutOverlay = document.getElementById('checkout-overlay');
  const coDueEl = document.getElementById('co-due');
  const coPaidEl = document.getElementById('co-paid');
  const coChangeNeedEl = document.getElementById('co-change-need');
  const coPlateValEl = document.getElementById('co-plate-val');
  const plateMoneyListEl = document.getElementById('plate-money-list');
  const btnClearPlate = document.getElementById('btn-clear-plate');
  const btnConfirmCheckout = document.getElementById('btn-confirm-checkout');

  // 第二階段 DOM
  const orderTitleEl = document.getElementById('order-title');
  const orderItemsEl = document.getElementById('order-items');
  const trayZone = document.getElementById('tray-zone');
  const btnServe = document.getElementById('btn-serve');
  const startOverlay = document.getElementById('kitchen-start-overlay');
  const btnStartKitchen = document.getElementById('btn-start-kitchen');
  const summaryOverlay = document.getElementById('summary-overlay');
  const summaryDetailsEl = document.getElementById('summary-details');
  const btnFinishDay = document.getElementById('btn-finish-day');

  // ================================
  // 常數與素材對照
  // ================================
  const COUNTER_BASE = '../../assets/theater/counter/';
  const MONEY_BASE = '../../assets/store/money/';
  const AUDIO_BASE = '../../assets/audio/';
  const CUSTOMER_BASE = '../../assets/customer/';

  const PHASE1_DURATION_SEC = 300; // 09:00 ~ 14:00 (5 分鐘)
  const PHASE2_DURATION_SEC = 180; // 14:00 ~ 17:00 (3 分鐘)
  const MAX_TRAY_ITEMS = 4;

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

  const FOOD_GRID_ORDER = [
    'popcorn_plain', 'drink_black', 'drink_milktea',
    'popcorn_caramel', 'drink_green', null,
    'popcorn_choco', 'drink_coffee', null
  ];

  // ================================
  // 音效工具
  // ================================
  function playSfxSegment(filename, startSec = 0, durationMs = null) {
    try {
      const audio = new Audio(`${AUDIO_BASE}${filename}`);
      audio.volume = 0.85;
      const run = () => {
        if (startSec > 0) audio.currentTime = startSec;
        audio.play().catch(() => {});
        if (durationMs) setTimeout(() => audio.pause(), durationMs);
      };
      if (startSec > 0) {
        audio.addEventListener('loadedmetadata', run, { once: true });
        audio.load();
      } else {
        run();
      }
    } catch (_) {}
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2000);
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

  // 追蹤今日剩餘可用庫存（避免第一階段超賣）
  const workingInventory = { ...TheaterStore.getState().inventory };

  // 各場次已售出座位：{ [dramaId]: Set(['1A', '2A', ...]) }
  const occupiedByShow = {};
  activeShows.forEach((s) => { occupiedByShow[s.drama.id] = new Set(); });

  const totalGuestsToday = randInt(5, 8);
  let guestIndex = 0;
  let currentGuest = null;
  let currentStep = 'intro'; // intro -> drama -> tickets -> seat_pref -> seats -> seat_ok -> food_ask -> food -> receipt -> checkout

  // 玩家目前為這組客人選擇的資料
  let selDramaId = null;
  let selTickets = { adult: 0, student: 0, concession: 0 };
  let selSeats = [];
  let selFood = {};
  let checkoutDue = 0;
  let checkoutPaid = 0;
  let plateCoins = [];

  // 今日營業累計數據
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

  const pendingOrders = []; // 傳遞給第二階段出餐檯的訂單

  // 時間控制
  let phase1Elapsed = 0;
  let phase1Timer = null;
  let phase1TimeUp = false;

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // ================================
  // 第一階段時鐘（09:00 ~ 14:00）
  // ================================
  function updatePhase1Clock() {
    const totalMinutes = 9 * 60 + Math.min(phase1Elapsed, PHASE1_DURATION_SEC);
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    hudClockEl.textContent = `${hh}:${mm}`;
    hudClockEl.classList.toggle('is-urgent', PHASE1_DURATION_SEC - phase1Elapsed <= 30);
  }

  function startPhase1Timer() {
    updatePhase1Clock();
    phase1Timer = setInterval(() => {
      phase1Elapsed += 1;
      updatePhase1Clock();
      if (phase1Elapsed >= PHASE1_DURATION_SEC) {
        clearInterval(phase1Timer);
        phase1TimeUp = true;
        // 若正在接待中，讓玩家送走這組客人再切換；否則立即切換
        if (!currentGuest) triggerTransitionToKitchen();
      }
    }, 1000);
  }

  // ================================
  // 生成一組客人需求
  // ================================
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
          run++;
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
    // 找出還有空位的場次
    const openShows = activeShows.filter((s) => getAvailableSeats(s.drama.id).length > 0);
    if (openShows.length === 0 || guestIndex >= totalGuestsToday || phase1TimeUp) {
      triggerTransitionToKitchen();
      return;
    }

    guestIndex += 1;
    hudGuestEl.textContent = `第 ${guestIndex} / ${totalGuestsToday} 組`;

    const show = pickRandom(openShows);
    const drama = show.drama;
    const availSeats = getAvailableSeats(drama.id);
    const maxBuy = Math.min(9, drama.maxGroup || 4, availSeats.length);
    const minBuy = Math.min(maxBuy, drama.minGroup || 1);
    const ticketTotal = randInt(minBuy, maxBuy);

    const customer = pickRandom(CUSTOMERS);
    const wantTickets = { adult: 0, student: 0, concession: 0 };
    // 70% 機率買符合角色分類的票種，30% 混搭其他票種
    for (let i = 0; i < ticketTotal; i++) {
      const tType = Math.random() < 0.7 ? customer.defaultTicket : pickRandom(['adult', 'student', 'concession']);
      wantTickets[tType] += 1;
    }

    // 座位偏好（偶爾提出：連座 / 前兩排 / 後兩排）
    const prefCandidates = ['none'];
    if (ticketTotal >= 2 && ticketTotal <= 6 && hasConsecutiveRun(drama.id, ticketTotal)) {
      prefCandidates.push('consecutive', 'consecutive');
    }
    const frontCount = availSeats.filter((c) => c.endsWith('A') || c.endsWith('B')).length;
    const backCount = availSeats.filter((c) => c.endsWith('C') || c.endsWith('D')).length;
    if (frontCount >= ticketTotal) prefCandidates.push('front');
    if (backCount >= ticketTotal) prefCandidates.push('back');
    const seatPref = pickRandom(prefCandidates);

    // 餐點加購（只點目前庫存做得出的品項）
    const wantFood = {};
    const foodChance = (drama.baseFoodRate || 40) / 100;
    if (Math.random() < foodChance) {
      const desiredCount = randInt(1, Math.min(4, ticketTotal));
      for (let i = 0; i < desiredCount; i++) {
        const makeable = TheaterStore.MENU_ITEMS.filter((m) => canMakeWithWorkingInv(m.id));
        if (makeable.length === 0) break;
        const picked = pickRandom(makeable);
        wantFood[picked.id] = (wantFood[picked.id] || 0) + 1;
        consumeWorkingInv(picked.id);
      }
    }

    currentGuest = {
      guestNo: guestIndex,
      customer,
      drama,
      wantTickets,
      ticketTotal,
      seatPref,
      wantFood,
      hasFood: Object.keys(wantFood).length > 0
    };

    // 重置本組操作選擇
    selDramaId = null;
    selTickets = { adult: 0, student: 0, concession: 0 };
    selSeats = [];
    selFood = {};
    TheaterStore.MENU_ITEMS.forEach((m) => { selFood[m.id] = 0; });

    guestSpriteEl.src = customer.img;
    deskScreenText.textContent = '...';
    setStep('intro');
  }

  // ================================
  // 步驟切換與畫面渲染（ex23 ~ ex31）
  // ================================
  function hideAllSteps() {
    [stepDialogue, stepDrama, stepTickets, stepSeats, stepFood, stepReceipt].forEach((el) => {
      el.hidden = true;
    });
  }

  function formatTicketList(tObj) {
    return Object.entries(tObj)
      .filter(([, q]) => q > 0)
      .map(([k, q]) => `<b>${q}張${TICKET_NAMES[k]}</b>`)
      .join('、');
  }

  function formatFoodList(fObj) {
    return Object.entries(fObj)
      .filter(([, q]) => q > 0)
      .map(([id, q]) => {
        const meta = ITEM_META[id];
        const unit = meta.category === 'popcorn' ? '份' : '杯';
        return `<b>${q}${unit}${meta.name}</b>`;
      })
      .join('、');
  }

  function setStep(step) {
    currentStep = step;
    hideAllSteps();
    btnStepLabel.textContent = step === 'receipt' ? '結帳' : '確認';

    if (step === 'intro') {
      stepDialogue.hidden = false;
      dialogueTextEl.innerHTML = `你好～我想要購買 ${formatTicketList(currentGuest.wantTickets)}，我們要看 <b>${currentGuest.drama.title}</b>。`;
      return;
    }

    if (step === 'drama') {
      stepDrama.hidden = false;
      renderDramaChoices();
      return;
    }

    if (step === 'tickets') {
      stepTickets.hidden = false;
      const d = TheaterStore.getDramaById(selDramaId);
      ticketDramaSubEl.textContent = `（劇目：${d ? d.title : ''}）`;
      updateTicketCountUI();
      return;
    }

    if (step === 'seat_pref') {
      stepDialogue.hidden = false;
      const prefMsg = {
        consecutive: '我們的位置想要 <b>連在一起</b>。',
        front: '我們想坐 <b>前兩排（A、B 排）</b>，比較看得清楚！',
        back: '我們想坐 <b>後兩排（C、D 排）</b>，視野比較好。',
        none: '座位沒有特別要求，幫我們安排就可以了。'
      };
      dialogueTextEl.innerHTML = prefMsg[currentGuest.seatPref];
      return;
    }

    if (step === 'seats') {
      stepSeats.hidden = false;
      renderSeatsGrid();
      return;
    }

    if (step === 'seat_ok') {
      stepDialogue.hidden = false;
      dialogueTextEl.innerHTML = '太好了！這是我們想要的位置。';
      return;
    }

    if (step === 'food_ask') {
      stepDialogue.hidden = false;
      dialogueTextEl.innerHTML = `我們想加購 ${formatFoodList(currentGuest.wantFood)}。`;
      return;
    }

    if (step === 'food') {
      stepFood.hidden = false;
      renderFoodAddonGrid();
      return;
    }

    if (step === 'receipt') {
      stepReceipt.hidden = false;
      renderReceipt();
    }
  }

  function renderDramaChoices() {
    dramaChoicesEl.innerHTML = '';
    activeShows.forEach(({ drama }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `drama-choice-btn${selDramaId === drama.id ? ' is-selected' : ''}`;
      btn.innerHTML = `<img src="${drama.poster}" alt="${drama.title}" />`;
      btn.addEventListener('click', () => {
        selDramaId = drama.id;
        renderDramaChoices();
      });
      dramaChoicesEl.appendChild(btn);
    });
  }

  function updateTicketCountUI() {
    document.getElementById('cnt-adult').textContent = selTickets.adult;
    document.getElementById('cnt-student').textContent = selTickets.student;
    document.getElementById('cnt-concession').textContent = selTickets.concession;
  }

  function renderSeatsGrid() {
    const drama = TheaterStore.getDramaById(selDramaId);
    seatsDramaNameEl.textContent = drama ? drama.title : '';
    document.getElementById('badge-adult').textContent = selTickets.adult;
    document.getElementById('badge-student').textContent = selTickets.student;
    document.getElementById('badge-concession').textContent = selTickets.concession;

    const occ = occupiedByShow[selDramaId];
    seatsGridEl.innerHTML = '';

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
        seatsGridEl.appendChild(btn);
      }
    });
  }

  function validateSeatPref() {
    if (selSeats.length !== currentGuest.ticketTotal) {
      showToast(`請選擇剛好 ${currentGuest.ticketTotal} 個座位！`);
      return false;
    }
    const pref = currentGuest.seatPref;
    if (pref === 'front') {
      const ok = selSeats.every((c) => c.endsWith('A') || c.endsWith('B'));
      if (!ok) { showToast('客人希望坐前兩排（A、B 排）喔！'); return false; }
    } else if (pref === 'back') {
      const ok = selSeats.every((c) => c.endsWith('C') || c.endsWith('D'));
      if (!ok) { showToast('客人希望坐後兩排（C、D 排）喔！'); return false; }
    } else if (pref === 'consecutive') {
      const rows = new Set(selSeats.map((c) => c.slice(-1)));
      if (rows.size !== 1) { showToast('客人希望位置連在一起（同一排相鄰）喔！'); return false; }
      const cols = selSeats.map((c) => parseInt(c, 10)).sort((a, b) => a - b);
      for (let i = 1; i < cols.length; i++) {
        if (cols[i] !== cols[i - 1] + 1) {
          showToast('客人希望位置連在一起（相鄰座位）喔！');
          return false;
        }
      }
    }
    return true;
  }

  function renderFoodAddonGrid() {
    foodAddonGridEl.innerHTML = '';
    FOOD_GRID_ORDER.forEach((menuId) => {
      if (!menuId) {
        foodAddonGridEl.appendChild(document.createElement('div'));
        return;
      }
      const qty = selFood[menuId] || 0;
      const box = document.createElement('div');
      box.className = `food-addon-item${qty > 0 ? ' is-active' : ''}`;
      box.innerHTML = `
        <img src="${ITEM_IMAGES[menuId]}" alt="${ITEM_META[menuId].name}" />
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
      foodAddonGridEl.appendChild(box);
    });
  }

  function renderReceipt() {
    receiptLinesEl.innerHTML = '';
    let total = 0;

    ['adult', 'student', 'concession'].forEach((k) => {
      const q = selTickets[k];
      if (q <= 0) return;
      const sub = q * TICKET_PRICES[k];
      total += sub;
      receiptLinesEl.innerHTML += `<div class="receipt-line"><span>${TICKET_NAMES[k]} ×${q}</span><span>${sub} G</span></div>`;
    });

    Object.entries(selFood).forEach(([id, q]) => {
      if (q <= 0) return;
      const sub = q * ITEM_META[id].price;
      total += sub;
      receiptLinesEl.innerHTML += `<div class="receipt-line"><span>${ITEM_META[id].name} ×${q}</span><span>${sub} G</span></div>`;
    });

    checkoutDue = total;
    receiptTotalEl.textContent = `${total} G`;
    deskScreenText.textContent = `${total} G`;
    receiptDramaBoxEl.textContent = currentGuest.drama.title;

    receiptSeatGridEl.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('div');
      if (selSeats[i]) {
        cell.className = 'receipt-seat-cell';
        cell.textContent = selSeats[i];
      } else {
        cell.className = 'receipt-seat-cell is-empty';
      }
      receiptSeatGridEl.appendChild(cell);
    }
  }

  // ================================
  // 確認按鈕推進流程
  // ================================
  function handleStepAdvance() {
    if (!currentGuest) return;

    if (currentStep === 'intro') {
      setStep('drama');
      return;
    }

    if (currentStep === 'drama') {
      if (!selDramaId) { showToast('請先選擇劇目場次！'); return; }
      if (selDramaId !== currentGuest.drama.id) {
        showToast(`客人想看的是《${currentGuest.drama.title}》喔！`);
        return;
      }
      setStep('tickets');
      return;
    }

    if (currentStep === 'tickets') {
      const w = currentGuest.wantTickets;
      if (selTickets.adult !== w.adult || selTickets.student !== w.student || selTickets.concession !== w.concession) {
        showToast('票種或張數好像不太對，請再確認一下客人的需求！');
        return;
      }
      setStep('seat_pref');
      return;
    }

    if (currentStep === 'seat_pref') {
      setStep('seats');
      return;
    }

    if (currentStep === 'seats') {
      if (!validateSeatPref()) return;
      setStep('seat_ok');
      return;
    }

    if (currentStep === 'seat_ok') {
      if (currentGuest.hasFood) {
        setStep('food_ask');
      } else {
        setStep('receipt');
      }
      return;
    }

    if (currentStep === 'food_ask') {
      setStep('food');
      return;
    }

    if (currentStep === 'food') {
      const match = TheaterStore.MENU_ITEMS.every((m) => (selFood[m.id] || 0) === (currentGuest.wantFood[m.id] || 0));
      if (!match) {
        showToast('加購餐點的品項或數量好像不太對喔！');
        return;
      }
      setStep('receipt');
      return;
    }

    if (currentStep === 'receipt') {
      openCheckoutOverlay();
    }
  }

  // ================================
  // 結帳找零覆蓋層（魔藥店同款）
  // ================================
  function openCheckoutOverlay() {
    // 客人支付金額（向上取整到合理的 50G / 100G 鈔票組合）
    if (checkoutDue <= 50) checkoutPaid = 50;
    else if (checkoutDue <= 100) checkoutPaid = 100;
    else checkoutPaid = Math.ceil(checkoutDue / 50) * 50;

    plateCoins = [];
    coDueEl.textContent = `${checkoutDue} G`;
    coPaidEl.textContent = `${checkoutPaid} G`;
    coChangeNeedEl.textContent = `${checkoutPaid - checkoutDue} G`;
    renderPlate();

    checkoutOverlay.classList.add('is-open');
    checkoutOverlay.setAttribute('aria-hidden', 'false');
  }

  function renderPlate() {
    const sum = plateCoins.reduce((acc, v) => acc + v, 0);
    coPlateValEl.textContent = `${sum} G`;
    plateMoneyListEl.innerHTML = '';

    plateCoins.forEach((denom, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'plate-coin-btn';
      btn.innerHTML = `<img src="${MONEY_BASE}icon-${denom}g.png" alt="${denom}G" />`;
      btn.addEventListener('click', () => {
        plateCoins.splice(idx, 1);
        playSfxSegment(denom >= 50 ? 'sfx-paper.mp3' : 'sfx-coin.mp3');
        renderPlate();
      });
      plateMoneyListEl.appendChild(btn);
    });
  }

  document.querySelectorAll('.money-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const denom = Number(btn.dataset.denom);
      plateCoins.push(denom);
      playSfxSegment(denom >= 50 ? 'sfx-paper.mp3' : 'sfx-coin.mp3');
      renderPlate();
    });
  });

  btnClearPlate.addEventListener('click', () => {
    plateCoins = [];
    renderPlate();
  });

  btnConfirmCheckout.addEventListener('click', () => {
    const need = checkoutPaid - checkoutDue;
    const given = plateCoins.reduce((acc, v) => acc + v, 0);
    if (given !== need) {
      showToast(`找零金額不對喔！應找 ${need} G，目前碟上為 ${given} G。`);
      return;
    }

    // 1. 鎖定座位
    selSeats.forEach((code) => occupiedByShow[selDramaId].add(code));

    // 2. 紀錄統計與票券收入
    const ticketRev =
      selTickets.adult * TICKET_PRICES.adult +
      selTickets.student * TICKET_PRICES.student +
      selTickets.concession * TICKET_PRICES.concession;

    dayStats.guests += 1;
    dayStats.ticketsSold += currentGuest.ticketTotal;
    dayStats.adultTickets += selTickets.adult;
    dayStats.studentTickets += selTickets.student;
    dayStats.concessionTickets += selTickets.concession;
    dayStats.ticketRevenue += ticketRev;

    // 3. 若有加購餐點，扣除實際原物料庫存並加入出餐檯排程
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

    checkoutOverlay.classList.remove('is-open');
    checkoutOverlay.setAttribute('aria-hidden', 'true');
    currentGuest = null;

    showToast('結帳完成！');
    setTimeout(() => generateNextGuest(), 500);
  });

  // ================================
  // 轉場：14:00 切換至第二階段出餐檯
  // ================================
  function triggerTransitionToKitchen() {
    clearInterval(phase1Timer);

    // 若第一階段完全無人點餐，直接進入今日結算
    if (pendingOrders.length === 0) {
      finishFullDay(0, 0);
      return;
    }

    transitionOverlay.classList.add('is-open');
    transitionOverlay.setAttribute('aria-hidden', 'false');

    setTimeout(() => {
      transitionOverlay.classList.remove('is-open');
      transitionOverlay.setAttribute('aria-hidden', 'true');

      phaseTicketing.classList.remove('is-active');
      phaseKitchen.classList.add('is-active');
      hudGuestEl.style.display = 'none';
      hudClockEl.textContent = '14:00';
      hudClockEl.classList.remove('is-urgent');

      startOverlay.classList.add('is-open');
      startOverlay.setAttribute('aria-hidden', 'false');
    }, 3000);
  }

  // ================================
  // 第二階段：出餐檯（14:00 - 17:00）
  // ================================
  let currentOrderIdx = 0;
  let trayItems = [];
  let uidCounter = 1;
  let isKitchenRunning = false;
  let phase2Elapsed = 0;
  let phase2Timer = null;
  let completedOrderCount = 0;

  function updatePhase2Clock() {
    const totalMinutes = 14 * 60 + Math.min(phase2Elapsed, PHASE2_DURATION_SEC);
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    hudClockEl.textContent = `${hh}:${mm}`;
    hudClockEl.classList.toggle('is-urgent', PHASE2_DURATION_SEC - phase2Elapsed <= 30);
  }

  function startKitchenTimer() {
    if (isKitchenRunning) return;
    isKitchenRunning = true;
    startOverlay.classList.remove('is-open');
    startOverlay.setAttribute('aria-hidden', 'true');

    renderOrderBanner();
    updatePhase2Clock();

    phase2Timer = setInterval(() => {
      phase2Elapsed += 1;
      updatePhase2Clock();
      if (phase2Elapsed >= PHASE2_DURATION_SEC) {
        finishKitchenPhase();
      }
    }, 1000);
  }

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
      span.textContent = remQty <= 0 ? `${meta.name} ×${totalQty} ✓` : `${meta.name} ×${remQty}`;
      orderItemsEl.appendChild(span);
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
      playSfxSegment('sfx-pouringpopcorn.mp3', 0, 2000);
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

    if (action.startsWith('drink-')) {
      const drinkMap = {
        'drink-black':   'drink_black',
        'drink-green':   'drink_green',
        'drink-coffee':  'drink_coffee',
        'drink-milktea': 'drink_milktea'
      };
      const emptyCup = trayItems.find((t) => t.id === 'cup_empty');
      if (!emptyCup) { showToast('請先點擊右側紙杯取得空飲料杯！'); return; }
      playSfxSegment('sfx-fillingwater.mp3', 1, 2000);
      emptyCup.id = drinkMap[action];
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

    const isValidBatch = Object.entries(trayCounts).every(([itemId, qty]) => (order.remaining[itemId] || 0) >= qty);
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
      completedOrderCount += 1;
      currentOrderIdx += 1;
      showToast('出餐完成！');
    } else {
      showToast('已送出這批餐點，請繼續完成剩餘品項！');
    }

    renderOrderBanner();
    if (currentOrderIdx >= pendingOrders.length) finishKitchenPhase();
  }

  function finishKitchenPhase() {
    isKitchenRunning = false;
    clearInterval(phase2Timer);

    const unfinished = pendingOrders.slice(currentOrderIdx);
    let penaltyTotal = 0;
    unfinished.forEach((order) => {
      let orderPrice = 0;
      Object.entries(order.items).forEach(([itemId, qty]) => {
        if (ITEM_META[itemId]) orderPrice += ITEM_META[itemId].price * qty;
      });
      penaltyTotal += Math.round(orderPrice * 1.2);
    });

    finishFullDay(unfinished.length, penaltyTotal);
  }

  // ================================
  // 每日打烊結算與寫入存檔
  // ================================
  function finishFullDay(unfinishedCount, penaltyTotal) {
    const netTotal = dayStats.ticketRevenue + dayStats.foodRevenue - penaltyTotal;

    // 寫入金額與每日紀錄
    const state = TheaterStore.getState();
    state.money = Math.max(0, state.money + netTotal);
    TheaterStore.saveState(state);
    TheaterStore.finishDay({
      ...dayStats,
      expGain: Math.max(10, dayStats.guests * 5)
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

    summaryDetailsEl.innerHTML = html;
    summaryOverlay.classList.add('is-open');
    summaryOverlay.setAttribute('aria-hidden', 'false');
  }

  // ================================
  // 事件綁定與啟動
  // ================================
  stepDialogue.addEventListener('click', handleStepAdvance);
  btnStepConfirm.addEventListener('click', handleStepAdvance);

  document.querySelectorAll('.ticket-card-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.ticket;
      selTickets[t] += 1;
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

  btnStartKitchen.addEventListener('click', startKitchenTimer);
  btnServe.addEventListener('click', handleServe);

  function goBackToLobby() {
    clearInterval(phase1Timer);
    clearInterval(phase2Timer);
    if (window.UniTransition && typeof UniTransition.navigateTo === 'function') {
      UniTransition.navigateTo('./theater.html', { keepBgm: false });
    } else {
      window.location.href = './theater.html';
    }
  }

  btnBack.addEventListener('click', goBackToLobby);
  btnFinishDay.addEventListener('click', goBackToLobby);

  // 啟動第一階段
  startPhase1Timer();
  generateNextGuest();
});
