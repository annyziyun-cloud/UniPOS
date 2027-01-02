// modules/theater/js/theater-data.js
(function (global) {
  const STORAGE_KEY = 'unipos_module_theater';

  // ================================
  // 1. 營業與座位常數
  // ================================
  const THEATER_CONFIG = {
    defaultName: 'XXX劇院',
    startingMoney: 1000,
    expPerLevel: 100,
    maxInventory: 200,
    dramaRentCost: 500,
    dramaDurationDays: 5,
    scheduleSlots: 3, // 每日最多 3 場，1 部劇只能排 1 場
    seats: {
      rows: 6,
      cols: 4,
      total: 24
    },
    timeline: {
      phase1: {
        id: 'counter',
        label: '櫃檯售票與點餐',
        startTime: '10:00',
        endTime: '14:00',
        durationSec: 240, // 4 分鐘
        minGuests: 5,
        maxGuests: 8
      },
      transition: {
        time: '14:00',
        durationSec: 4, // 約 3～5 秒
        message: '劇目快開播了! 請前往出餐檯協助出餐。'
      },
      phase2: {
        id: 'kitchen',
        label: '出餐檯',
        startTime: '14:00',
        endTime: '15:00',
        durationSec: 60 // 1 分鐘
      }
    }
  };

  // ================================
  // 2. 進貨原物料規格（初始庫存皆為 0）
  // ================================
  const SUPPLIES = [
    { id: 'corn',          name: '玉米粒',       unit: '箱', packCost: 80, packQty: 20, recommendMin: 10, category: 'popcorn' },
    { id: 'syrup_caramel', name: '糖漿（焦糖）',   unit: '包', packCost: 30, packQty: 15, recommendMin: 5,  category: 'popcorn' },
    { id: 'syrup_choco',   name: '糖漿（巧克力）', unit: '包', packCost: 35, packQty: 15, recommendMin: 5,  category: 'popcorn' },
    { id: 'drink_black',   name: '飲料（紅茶）',   unit: '箱', packCost: 50, packQty: 15, recommendMin: 5,  category: 'drink' },
    { id: 'drink_green',   name: '飲料（綠茶）',   unit: '箱', packCost: 50, packQty: 15, recommendMin: 5,  category: 'drink' },
    { id: 'drink_coffee',  name: '飲料（咖啡）',   unit: '箱', packCost: 60, packQty: 15, recommendMin: 5,  category: 'drink' },
    { id: 'drink_milktea', name: '飲料（奶茶）',   unit: '箱', packCost: 70, packQty: 15, recommendMin: 5,  category: 'drink' },
    { id: 'cup',           name: '紙杯',         unit: '箱', packCost: 50, packQty: 30, recommendMin: 10, category: 'container' },
    { id: 'bucket',        name: '爆米花紙桶',   unit: '箱', packCost: 50, packQty: 30, recommendMin: 10, category: 'container' }
  ];

  // ================================
  // 3. 票種與餐點售價（含製作配方）
  // ================================
  const TICKET_TYPES = [
    { id: 'adult',      name: '一般票', price: 30, desc: '一般觀眾' },
    { id: 'student',    name: '學童票', price: 20, desc: '學生與兒童' },
    { id: 'concession', name: '優待票', price: 15, desc: '長者、邊境軍隊' }
  ];

  const MENU_ITEMS = [
    // 爆米花類
    {
      id: 'popcorn_plain',
      name: '原味爆米花',
      category: 'popcorn',
      price: 8,
      recipe: { corn: 1, bucket: 1 }
    },
    {
      id: 'popcorn_caramel',
      name: '焦糖爆米花',
      category: 'popcorn',
      price: 12,
      recipe: { corn: 1, syrup_caramel: 1, bucket: 1 }
    },
    {
      id: 'popcorn_choco',
      name: '巧克力爆米花',
      category: 'popcorn',
      price: 14,
      recipe: { corn: 1, syrup_choco: 1, bucket: 1 }
    },
    // 飲料類
    {
      id: 'drink_black',
      name: '紅茶',
      category: 'drink',
      price: 8,
      recipe: { drink_black: 1, cup: 1 }
    },
    {
      id: 'drink_green',
      name: '綠茶',
      category: 'drink',
      price: 10,
      recipe: { drink_green: 1, cup: 1 }
    },
    {
      id: 'drink_coffee',
      name: '咖啡',
      category: 'drink',
      price: 12,
      recipe: { drink_coffee: 1, cup: 1 }
    },
    {
      id: 'drink_milktea',
      name: '奶茶',
      category: 'drink',
      price: 15,
      recipe: { drink_milktea: 1, cup: 1 }
    }
  ];

  // ================================
  // 4. 可租借劇目目錄（9 部：每部 500G / 5 天，正向加成）
  // ================================
  const DRAMA_CATALOG = [
    {
      id: 'starlight_waltz',
      title: '星光華爾滋',
      genre: '愛情',
      stars: 2,
      rentCost: 500,
      durationDays: 5,
      poster: '../../assets/theater/drama/1.jpg',
      promo: '午夜鐘聲響起前，來一場跨越身分的浪漫共舞！小鎮情侶公認的約會首選。',
      popularityBonus: 0.15,
      foodRateBonus: 0.15,
      itemBonuses: { drink: 0.10 },
      bonusText: '人氣 +15%・餐點 +15%・飲料額外 +10%',
      unlock: { type: 'default', text: '開局解鎖' }
    },
    {
      id: 'bakery_ghost',
      title: '麵包店幽靈',
      genre: '喜劇',
      stars: 1,
      rentCost: 500,
      durationDays: 5,
      poster: '../../assets/theater/drama/2.jpg',
      promo: '誰偷吃了剛出爐的克林姆麵包？笑到肚子痛的年度爆笑小品，保證讓你捧腹大笑！',
      popularityBonus: 0.10,
      foodRateBonus: 0.10,
      itemBonuses: { popcorn: 0.20 },
      bonusText: '人氣 +10%・餐點 +10%・爆米花額外 +20%',
      unlock: { type: 'default', text: '開局解鎖' }
    },
    {
      id: 'iron_express',
      title: '鐵道夜行車',
      genre: '冒險',
      stars: 1,
      rentCost: 500,
      durationDays: 5,
      poster: '../../assets/theater/drama/3.jpg',
      promo: '迷霧山谷的末班車即將發車——握緊你的車票，踏上尋找失落懷錶的奇幻冒險！',
      popularityBonus: 0.20,
      foodRateBonus: 0.10,
      itemBonuses: {},
      bonusText: '人氣 +20%・餐點 +10%',
      unlock: { type: 'default', text: '開局解鎖' }
    },
    {
      id: 'clockwork_spy',
      title: '發條密探',
      genre: '懸疑',
      stars: 3,
      rentCost: 500,
      durationDays: 5,
      poster: '../../assets/theater/drama/4.jpg',
      promo: '名畫在眾目睽睽下憑空消失！機械偵探步步逼近真相，不到最後一刻絕不揭曉的燒腦神劇。',
      popularityBonus: 0.40,
      foodRateBonus: 0.40,
      itemBonuses: { drink_coffee: 0.20, drink_black: 0.20 },
      bonusText: '人氣 +40%・餐點 +40%・咖啡／紅茶額外 +20%',
      unlock: { type: 'level', value: 2, text: '劇院達 Lv.2 解鎖' }
    },
    {
      id: 'freya_greenhouse',
      title: '弗蕾亞的溫室',
      genre: '奇幻',
      stars: 4,
      rentCost: 500,
      durationDays: 5,
      poster: '../../assets/theater/drama/5.jpg',
      promo: '推開會說話的玻璃門，在月光花盛開的夜晚，找回你遺忘已久的那段溫柔記憶。',
      popularityBonus: 0.50,
      foodRateBonus: 0.65,
      itemBonuses: { drink_milktea: 0.80 },
      bonusText: '人氣 +50%・餐點 +65%・奶茶額外 +80%',
      unlock: { type: 'level', value: 3, text: '劇院達 Lv.3 解鎖' }
    },
    {
      id: 'crimson_encore',
      title: '紅絲絨安可曲',
      genre: '歌劇',
      stars: 5,
      rentCost: 500,
      durationDays: 5,
      poster: '../../assets/theater/drama/6.jpg',
      promo: '全城一票難求的殿堂級傳奇歌劇！當紅絲絨布幕緩緩升起，見證最震撼人心的藝術饗宴。',
      popularityBonus: 0.80,
      foodRateBonus: 0.75,
      itemBonuses: { drink_milktea: 0.80 },
      bonusText: '人氣 +80%・餐點 +75%・奶茶額外 +80%',
      unlock: { type: 'level', value: 4, text: '劇院達 Lv.4 解鎖' }
    },
    {
      id: 'border_ballad',
      title: '邊境抒情詩',
      genre: '歷史',
      stars: 3,
      rentCost: 500,
      durationDays: 5,
      poster: '../../assets/theater/drama/7.jpg',
      promo: '獻給所有守護家園的無名英雄。一段跨越世代的動人史詩，請務必攜帶手帕入場。',
      popularityBonus: 0.60,
      foodRateBonus: 0.35,
      itemBonuses: { drink_coffee: 0.70 },
      bonusText: '人氣 +60%・餐點 +35%・咖啡額外 +70%',
      unlock: { type: 'stat', key: 'totalConcessionTickets', value: 50, text: '累計售出 50 張優待票解鎖' }
    },
    {
      id: 'cotton_candy_circus',
      title: '棉花糖馬戲團',
      genre: '童話',
      stars: 4,
      rentCost: 500,
      durationDays: 5,
      poster: '../../assets/theater/drama/8.jpg',
      promo: '會飛的紙飛機、變出糖果的魔術師！快帶上家裡的小寶貝，一起進入最甜蜜的奇幻午後！',
      popularityBonus: 0.70,
      foodRateBonus: 0.70,
      itemBonuses: { popcorn: 0.70 },
      bonusText: '人氣 +70%・餐點 +70%・爆米花額外 +70%',
      unlock: { type: 'stat', key: 'totalStudentTickets', value: 30, text: '累計售出 30 張學童票解鎖' }
    },
    {
      id: 'popcorn_thief',
      title: '爆米花大盜',
      genre: '喜劇',
      stars: 4,
      rentCost: 500,
      durationDays: 5,
      poster: '../../assets/theater/drama/9.jpg',
      promo: '兩個笨賊、一桶焦糖秘方、一場雞飛狗跳的戲院大追逐！看這部戲，手裡沒抱桶爆米花怎麼行？',
      popularityBonus: 0.50,
      foodRateBonus: 0.80,
      itemBonuses: { popcorn: 0.80 },
      bonusText: '人氣 +50%・餐點 +80%・爆米花額外 +80%',
      unlock: { type: 'stat', key: 'totalPopcornSold', value: 40, text: '累計售出 40 份爆米花解鎖' }
    }
  ];

  // ================================
  // 5. 等級稱號（與帳本連動）
  // ================================
  const LEVEL_TIERS = [
    { level: 1, title: '街角戲院',   reqExp: 0,   gemReward: 0, desc: '初始稱號' },
    { level: 2, title: '流行放映室', reqExp: 100, gemReward: 2, desc: '累積 100 EXP 解鎖' },
    { level: 3, title: '星光劇院',   reqExp: 200, gemReward: 2, desc: '累積 200 EXP 解鎖' },
    { level: 4, title: '皇家戲院',   reqExp: 300, gemReward: 2, desc: '累積 300 EXP 解鎖' },
    { level: 5, title: '傳奇劇院',   reqExp: 400, gemReward: 2, desc: '累積 400 EXP 解鎖' }
  ];

  // ================================
  // 6. 初始狀態建立與資料修復
  // ================================
  function createEmptyInventory() {
    const inv = {};
    SUPPLIES.forEach((s) => { inv[s.id] = 0; });
    return inv;
  }

  function createDefaultState() {
    return {
      shopName: THEATER_CONFIG.defaultName,
      money: THEATER_CONFIG.startingMoney,
      day: 1,
      exp: 0,
      inventory: createEmptyInventory(),
      rentedDramas: [],             // [{ dramaId, daysLeft }]
      schedule: [null, null, null], // 3 個場次槽位，存 dramaId（1 部只能排 1 場）
      claimedLevels: [1],
      claimedMilestones: [],
      ledger: [],                   // 每日營業紀錄（帳本第 3 跨頁）
      dailyLogs: [],                // 向下相容舊紀錄
      stats: {
        daysOperated: 0,
        totalGuests: 0,
        totalTicketsSold: 0,
        totalAdultTickets: 0,
        totalStudentTickets: 0,
        totalConcessionTickets: 0,
        totalPopcornSold: 0,
        totalDrinksSold: 0,
        soldOutShows: 0,
        perfectKitchenDays: 0,
        rentedDramaIds: [],
        totalRevenue: 0,
        totalExpenses: 0,
        maxDailyRevenue: 0
      }
    };
  }

  function normalizeState(raw) {
    const base = createDefaultState();
    const state = Object.assign({}, base, raw || {});

    state.inventory = Object.assign(createEmptyInventory(), state.inventory || {});
    state.stats = Object.assign({}, base.stats, state.stats || {});

    if (!Array.isArray(state.stats.rentedDramaIds)) state.stats.rentedDramaIds = [];
    if (!Array.isArray(state.rentedDramas)) state.rentedDramas = [];
    if (!Array.isArray(state.schedule) || state.schedule.length !== THEATER_CONFIG.scheduleSlots) {
      state.schedule = [null, null, null];
    }
    if (!Array.isArray(state.claimedLevels)) state.claimedLevels = [1];
    if (!Array.isArray(state.claimedMilestones)) state.claimedMilestones = [];
    if (!Array.isArray(state.ledger)) state.ledger = [];
    if (!Array.isArray(state.dailyLogs)) state.dailyLogs = [];

    return state;
  }

  // ================================
  // 7. 存檔讀寫（優先使用 UniStorage）
  // ================================
  function getState() {
    try {
      if (global.UniStorage && typeof global.UniStorage.getModuleData === 'function') {
        const saved = global.UniStorage.getModuleData('ticketing');
        if (saved) return normalizeState(saved);
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? normalizeState(JSON.parse(raw)) : createDefaultState();
    } catch (_) {
      return createDefaultState();
    }
  }

  function saveState(state) {
    const clean = normalizeState(state);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
      if (global.UniStorage && typeof global.UniStorage.saveModuleData === 'function') {
        global.UniStorage.saveModuleData('ticketing', clean);
      }
    } catch (_) {}
    return clean;
  }

  function resetState() {
    return saveState(createDefaultState());
  }

  function getOwnerName(state) {
    if (state && state.ownerName) return state.ownerName;
    if (global.UniStorage) {
      if (typeof global.UniStorage.getPlayerName === 'function') {
        const name = global.UniStorage.getPlayerName();
        if (name) return name;
      }
      if (typeof global.UniStorage.getProfile === 'function') {
        const profile = global.UniStorage.getProfile();
        if (profile) {
          const name = profile.ownerName || profile.playerName || profile.name;
          if (name) return name;
        }
      }
    }
    return '劇院館長';
  }

  // ================================
  // 8. 查詢與等級／解鎖判斷
  // ================================
  function getSupplyById(id) {
    return SUPPLIES.find((s) => s.id === id) || null;
  }

  function getDramaById(id) {
    return DRAMA_CATALOG.find((d) => d.id === id) || null;
  }

  function getMenuById(id) {
    return MENU_ITEMS.find((m) => m.id === id) || null;
  }

  function getLevelInfo(stateInput) {
    const state = stateInput || getState();
    let current = LEVEL_TIERS[0];
    for (const tier of LEVEL_TIERS) {
      if (state.exp >= tier.reqExp) current = tier;
    }
    return current;
  }

  function isDramaUnlocked(dramaOrId, stateInput) {
    const drama = typeof dramaOrId === 'string' ? getDramaById(dramaOrId) : dramaOrId;
    if (!drama) return false;
    if (!drama.unlock || drama.unlock.type === 'default') return true;

    const state = stateInput || getState();
    if (drama.unlock.type === 'level') {
      return getLevelInfo(state).level >= drama.unlock.value;
    }
    if (drama.unlock.type === 'stat') {
      return (state.stats[drama.unlock.key] || 0) >= drama.unlock.value;
    }
    return false;
  }

  function getRentedDrama(dramaId, stateInput) {
    const state = stateInput || getState();
    return state.rentedDramas.find((r) => r.dramaId === dramaId && r.daysLeft > 0) || null;
  }

  function getActiveShows(stateInput) {
    const state = stateInput || getState();
    return state.schedule
      .map((dramaId, slotIndex) => {
        if (!dramaId) return null;
        const rented = getRentedDrama(dramaId, state);
        const drama = getDramaById(dramaId);
        if (!rented || !drama) return null;
        return { slotIndex, drama, daysLeft: rented.daysLeft };
      })
      .filter(Boolean);
  }

  // ================================
  // 9. 核心業務邏輯（進貨、租片、排片、開業檢查）
  // ================================
  function buySupply(supplyId, packs = 1) {
    const item = getSupplyById(supplyId);
    const qty = Math.floor(Number(packs));
    if (!item || !Number.isFinite(qty) || qty <= 0) {
      return { ok: false, message: '無效的商品或數量' };
    }

    const state = getState();
    const currentStock = state.inventory[item.id] || 0;
    const addQty = item.packQty * qty;
    const maxLimit = THEATER_CONFIG.maxInventory || 200;

    if (currentStock + addQty > maxLimit) {
      return {
        ok: false,
        code: 'OVER_LIMIT',
        message: `超過庫存量上限！${item.name} 目前已有 ${currentStock} 份，購入 ${addQty} 份將超過上限 ${maxLimit} 份。`
      };
    }

    const totalCost = item.packCost * qty;
    if (state.money < totalCost) {
      return { ok: false, code: 'NO_MONEY', message: `金幣不足！需要 ${totalCost} G` };
    }

    state.money -= totalCost;
    state.inventory[item.id] = currentStock + addQty;
    state.stats.totalExpenses += totalCost;
    saveState(state);

    return {
      ok: true,
      state,
      message: `已購入 ${item.name} ${qty} ${item.unit}（+${addQty} 份）`
    };
  }

  function rentDrama(dramaId) {
    const drama = getDramaById(dramaId);
    if (!drama) return { ok: false, message: '找不到該劇目' };

    const state = getState();
    if (!isDramaUnlocked(drama, state)) {
      return { ok: false, message: `《${drama.title}》尚未解鎖（${drama.unlock.text}）` };
    }

    const existing = getRentedDrama(dramaId, state);
    if (existing) {
      return { ok: false, message: `《${drama.title}》已在租期內（剩餘 ${existing.daysLeft} 天）` };
    }

    if (state.money < drama.rentCost) {
      return { ok: false, message: `金幣不足！租借需要 ${drama.rentCost} G` };
    }

    state.money -= drama.rentCost;
    state.rentedDramas.push({ dramaId: drama.id, daysLeft: drama.durationDays });
    if (!state.stats.rentedDramaIds.includes(drama.id)) {
      state.stats.rentedDramaIds.push(drama.id);
    }
    state.stats.totalExpenses += drama.rentCost;
    saveState(state);

    return {
      ok: true,
      state,
      message: `成功租借《${drama.title}》（可播放 ${drama.durationDays} 天）`
    };
  }

  function setScheduleSlot(slotIndex, dramaId) {
    if (slotIndex < 0 || slotIndex >= THEATER_CONFIG.scheduleSlots) {
      return { ok: false, message: '場次編號錯誤' };
    }

    const state = getState();

    if (!dramaId) {
      state.schedule[slotIndex] = null;
      saveState(state);
      return { ok: true, state };
    }

    if (!getRentedDrama(dramaId, state)) {
      return { ok: false, message: '尚未租借此劇目或租期已到' };
    }

    // 若該劇目原本排在其他場次，自動從原場次移出（確保 1 部只能排 1 場）
    state.schedule = state.schedule.map((id, idx) => (idx !== slotIndex && id === dramaId ? null : id));
    state.schedule[slotIndex] = dramaId;
    saveState(state);

    return { ok: true, state };
  }

  function canOpenToday(stateInput) {
    const state = stateInput || getState();
    const activeShows = getActiveShows(state);

    if (activeShows.length === 0) {
      return {
        ok: false,
        reason: '請先租借劇目並至少安排 1 場演出，才能開始營業！',
        warnings: []
      };
    }

    // 檢查原物料是否低於推薦門檻（僅提醒，不阻擋開業）
    const warnings = [];
    const lowSupplies = SUPPLIES.filter((s) => (state.inventory[s.id] || 0) < s.recommendMin);
    if (lowSupplies.length === SUPPLIES.length) {
      warnings.push('目前尚未進貨任何餐飲原物料，今日將無法供應爆米花與飲料。');
    } else if (lowSupplies.length > 0) {
      const names = lowSupplies.slice(0, 3).map((s) => s.name).join('、');
      const suffix = lowSupplies.length > 3 ? ` 等 ${lowSupplies.length} 項` : '';
      warnings.push(`部分餐飲庫存偏低（${names}${suffix}），建議先至爆米花機補貨。`);
    }

    return {
      ok: true,
      activeShows,
      warnings
    };
  }

  function canMakeMenuItem(menuId, qty = 1, stateInput) {
    const menu = getMenuById(menuId);
    if (!menu || qty <= 0) return false;
    const state = stateInput || getState();
    return Object.entries(menu.recipe).every(([supId, need]) => {
      return (state.inventory[supId] || 0) >= need * qty;
    });
  }

  function consumeMenuItem(menuId, qty = 1) {
    const menu = getMenuById(menuId);
    if (!menu || qty <= 0) return { ok: false, message: '無效餐點' };

    const state = getState();
    if (!canMakeMenuItem(menuId, qty, state)) {
      return { ok: false, message: `${menu.name} 原物料不足` };
    }

    Object.entries(menu.recipe).forEach(([supId, need]) => {
      state.inventory[supId] -= need * qty;
    });

    saveState(state);
    return { ok: true, state };
  }

  function finishDay(daySummary = {}) {
    const state = getState();

    // 1. 扣減已租借劇目天數
    state.rentedDramas = state.rentedDramas
      .map((r) => ({ ...r, daysLeft: r.daysLeft - 1 }))
      .filter((r) => r.daysLeft > 0);

    // 2. 清除排片表中已到期的劇目
    const validIds = new Set(state.rentedDramas.map((r) => r.dramaId));
    state.schedule = state.schedule.map((id) => (id && validIds.has(id) ? id : null));

    // 3. 更新統計、金幣、EXP 與帳本紀錄
    const ticketRev = daySummary.ticketRevenue || 0;
    const foodRev = daySummary.foodRevenue || 0;
    const penaltyTotal = daySummary.penaltyTotal || 0;
    const netTotal = typeof daySummary.netTotal === 'number'
      ? daySummary.netTotal
      : ticketRev + foodRev - penaltyTotal;
    const expGain = typeof daySummary.expGain === 'number' ? daySummary.expGain : 1;

    state.money = Math.max(0, (state.money || 0) + netTotal);
    state.exp = (state.exp || 0) + expGain;

    state.stats.daysOperated += 1;
    state.stats.totalGuests += daySummary.guests || 0;
    state.stats.totalTicketsSold += daySummary.ticketsSold || 0;
    state.stats.totalAdultTickets += daySummary.adultTickets || 0;
    state.stats.totalStudentTickets += daySummary.studentTickets || 0;
    state.stats.totalConcessionTickets += daySummary.concessionTickets || 0;
    state.stats.totalPopcornSold += daySummary.popcornSold || 0;
    state.stats.totalDrinksSold += daySummary.drinksSold || 0;
    state.stats.soldOutShows += daySummary.soldOutShows || 0;
    if (daySummary.isPerfectKitchen) {
      state.stats.perfectKitchenDays += 1;
    }
    state.stats.totalRevenue += Math.max(0, netTotal);
    state.stats.maxDailyRevenue = Math.max(state.stats.maxDailyRevenue, netTotal);

    const logEntry = {
      day: state.stats.daysOperated,
      guests: daySummary.guests || 0,
      ticketsSold: daySummary.ticketsSold || 0,
      ticketRevenue: ticketRev,
      foodRevenue: foodRev,
      penaltyTotal,
      netTotal
    };
    state.ledger.push(logEntry);
    state.dailyLogs.push(logEntry);

    state.day += 1;

    return saveState(state);
  }

  // 對外公開 API
  global.TheaterStore = {
    CONFIG: THEATER_CONFIG,
    SUPPLIES,
    TICKET_TYPES,
    MENU_ITEMS,
    DRAMA_CATALOG,
    LEVEL_TIERS,
    getState,
    saveState,
    resetState,
    getOwnerName,
    getSupplyById,
    getDramaById,
    getMenuById,
    getLevelInfo,
    isDramaUnlocked,
    getRentedDrama,
    getActiveShows,
    buySupply,
    rentDrama,
    setScheduleSlot,
    canOpenToday,
    canMakeMenuItem,
    consumeMenuItem,
    finishDay
  };
})(window);
