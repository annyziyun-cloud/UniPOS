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
    dramaRentCost: 500,
    dramaDurationDays: 7,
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
        startTime: '09:00',
        endTime: '14:00',
        durationSec: 300, // 5 分鐘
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
        endTime: '17:00',
        durationSec: 180 // 3 分鐘
      }
    }
  };

  // ================================
  // 2. 進貨原物料規格（初始庫存皆為 0）
  // ================================
  const SUPPLIES = [
    { id: 'corn',          name: '玉米粒',       unit: '箱', packCost: 80, packQty: 50, recommendMin: 10, category: 'popcorn' },
    { id: 'syrup_caramel', name: '糖漿（焦糖）',   unit: '包', packCost: 30, packQty: 30, recommendMin: 5,  category: 'popcorn' },
    { id: 'syrup_choco',   name: '糖漿（巧克力）', unit: '包', packCost: 35, packQty: 30, recommendMin: 5,  category: 'popcorn' },
    { id: 'drink_black',   name: '飲料（紅茶）',   unit: '箱', packCost: 50, packQty: 30, recommendMin: 5,  category: 'drink' },
    { id: 'drink_green',   name: '飲料（綠茶）',   unit: '箱', packCost: 50, packQty: 30, recommendMin: 5,  category: 'drink' },
    { id: 'drink_coffee',  name: '飲料（咖啡）',   unit: '箱', packCost: 60, packQty: 30, recommendMin: 5,  category: 'drink' },
    { id: 'drink_milktea', name: '飲料（奶茶）',   unit: '箱', packCost: 70, packQty: 30, recommendMin: 5,  category: 'drink' },
    { id: 'cup',           name: '紙杯',         unit: '箱', packCost: 50, packQty: 50, recommendMin: 10, category: 'container' },
    { id: 'bucket',        name: '爆米花紙桶',   unit: '箱', packCost: 50, packQty: 50, recommendMin: 10, category: 'container' }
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
  // 4. 可租借劇目目錄（每部 500G / 7 天）
  // ================================
  const DRAMA_CATALOG = [
    { id: 'starlight_waltz',  title: '星光華爾滋',   genre: '愛情', rentCost: 500, durationDays: 7, poster: '../../assets/theater/icon-drama.png' },
    { id: 'clockwork_spy',    title: '發條密探',     genre: '懸疑', rentCost: 500, durationDays: 7, poster: '../../assets/theater/icon-drama.png' },
    { id: 'bakery_ghost',     title: '麵包店幽靈',   genre: '喜劇', rentCost: 500, durationDays: 7, poster: '../../assets/theater/icon-drama.png' },
    { id: 'iron_express',     title: '鐵道夜行車',   genre: '冒險', rentCost: 500, durationDays: 7, poster: '../../assets/theater/icon-drama.png' },
    { id: 'witch_garden',     title: '女巫的溫室',   genre: '奇幻', rentCost: 500, durationDays: 7, poster: '../../assets/theater/icon-drama.png' },
    { id: 'border_ballad',    title: '邊境抒情詩',   genre: '歷史', rentCost: 500, durationDays: 7, poster: '../../assets/theater/icon-drama.png' }
  ];

  // ================================
  // 5. 等級稱號（與帳本連動）
  // ================================
  const LEVEL_TIERS = [
    { level: 1, title: '見習劇院', reqExp: 0,   gemReward: 0, desc: '初始稱號' },
    { level: 2, title: '街角戲院', reqExp: 100, gemReward: 2, desc: '累積 100 EXP 解鎖' },
    { level: 3, title: '人氣舞台', reqExp: 200, gemReward: 2, desc: '累積 200 EXP 解鎖' },
    { level: 4, title: '黃金歌劇院', reqExp: 300, gemReward: 2, desc: '累積 300 EXP 解鎖' },
    { level: 5, title: '傳奇大劇院', reqExp: 400, gemReward: 2, desc: '累積 400 EXP 解鎖' }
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
      rentedDramas: [],           // [{ dramaId, daysLeft }]
      schedule: [null, null, null], // 3 個場次槽位，存 dramaId（1 部只能排 1 場）
      claimedLevels: [1],
      claimedMilestones: [],
      dailyLogs: [],              // 每日損益紀錄
      stats: {
        daysOperated: 0,
        totalGuests: 0,
        totalTicketsSold: 0,
        totalPopcornSold: 0,
        totalDrinksSold: 0,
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

    if (!Array.isArray(state.rentedDramas)) state.rentedDramas = [];
    if (!Array.isArray(state.schedule) || state.schedule.length !== THEATER_CONFIG.scheduleSlots) {
      state.schedule = [null, null, null];
    }
    if (!Array.isArray(state.claimedLevels)) state.claimedLevels = [1];
    if (!Array.isArray(state.claimedMilestones)) state.claimedMilestones = [];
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
    const fresh = createDefaultState();
    return saveState(fresh);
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
    return '見習店長';
  }

  // ================================
  // 8. 核心業務邏輯（進貨、租片、排片、開業檢查）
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

  // 進貨原物料
  function buySupply(supplyId, packs = 1) {
    const item = getSupplyById(supplyId);
    if (!item || packs <= 0) return { ok: false, message: '無效的商品或數量' };

    const state = getState();
    const totalCost = item.packCost * packs;
    if (state.money < totalCost) {
      return { ok: false, message: `金幣不足！需要 ${totalCost} G` };
    }

    state.money -= totalCost;
    state.inventory[item.id] = (state.inventory[item.id] || 0) + item.packQty * packs;
    state.stats.totalExpenses += totalCost;
    saveState(state);

    return {
      ok: true,
      state,
      message: `已購入 ${item.name} ${packs} ${item.unit}（+${item.packQty * packs} 份）`
    };
  }

  // 租借劇目（500G / 7天）
  function rentDrama(dramaId) {
    const drama = getDramaById(dramaId);
    if (!drama) return { ok: false, message: '找不到該劇目' };

    const state = getState();
    const existing = state.rentedDramas.find((r) => r.dramaId === dramaId && r.daysLeft > 0);
    if (existing) {
      return { ok: false, message: `《${drama.title}》已在租期內（剩餘 ${existing.daysLeft} 天）` };
    }

    if (state.money < drama.rentCost) {
      return { ok: false, message: `金幣不足！租借需要 ${drama.rentCost} G` };
    }

    state.money -= drama.rentCost;
    state.rentedDramas.push({ dramaId: drama.id, daysLeft: drama.durationDays });
    state.stats.totalExpenses += drama.rentCost;
    saveState(state);

    return {
      ok: true,
      state,
      message: `成功租借《${drama.title}》（可播放 ${drama.durationDays} 天）`
    };
  }

  // 排片：1 部劇只能排 1 場（傳入 null 代表清空該場次）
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

    const rented = state.rentedDramas.find((r) => r.dramaId === dramaId && r.daysLeft > 0);
    if (!rented) {
      return { ok: false, message: '尚未租借此劇目或租期已到' };
    }

    // 若該劇目原本排在其他場次，自動從原場次移出（確保 1 部只能排 1 場）
    state.schedule = state.schedule.map((id, idx) => (idx !== slotIndex && id === dramaId ? null : id));
    state.schedule[slotIndex] = dramaId;
    saveState(state);

    return { ok: true, state };
  }

  // 開業前檢查條件
  function canOpenToday(stateInput) {
    const state = stateInput || getState();
    const activeShows = state.schedule.filter((dramaId) => {
      if (!dramaId) return false;
      return state.rentedDramas.some((r) => r.dramaId === dramaId && r.daysLeft > 0);
    });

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

  // 檢查／扣除單份餐點原物料（供出餐檯使用）
  function canMakeMenuItem(menuId, qty = 1, stateInput) {
    const menu = getMenuById(menuId);
    if (!menu) return false;
    const state = stateInput || getState();
    return Object.entries(menu.recipe).every(([supId, need]) => {
      return (state.inventory[supId] || 0) >= need * qty;
    });
  }

  function consumeMenuItem(menuId, qty = 1) {
    const menu = getMenuById(menuId);
    if (!menu) return { ok: false, message: '無效餐點' };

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

  // 每日打烊結算：扣減租片天數、移除到期劇目、天數與經驗值 +1
  function finishDay(daySummary = {}) {
    const state = getState();

    // 1. 扣減已租借劇目天數
    state.rentedDramas = state.rentedDramas
      .map((r) => ({ ...r, daysLeft: r.daysLeft - 1 }))
      .filter((r) => r.daysLeft > 0);

    // 2. 清除排片表中已到期的劇目
    const validIds = new Set(state.rentedDramas.map((r) => r.dramaId));
    state.schedule = state.schedule.map((id) => (id && validIds.has(id) ? id : null));

    // 3. 更新統計與紀錄
    const ticketRev = daySummary.ticketRevenue || 0;
    const foodRev = daySummary.foodRevenue || 0;
    const totalRev = ticketRev + foodRev;

    state.stats.daysOperated += 1;
    state.stats.totalGuests += daySummary.guests || 0;
    state.stats.totalTicketsSold += daySummary.ticketsSold || 0;
    state.stats.totalPopcornSold += daySummary.popcornSold || 0;
    state.stats.totalDrinksSold += daySummary.drinksSold || 0;
    state.stats.totalRevenue += totalRev;
    state.stats.maxDailyRevenue = Math.max(state.stats.maxDailyRevenue, totalRev);

    state.dailyLogs.push({
      day: state.day,
      ticketRevenue: ticketRev,
      foodRevenue: foodRev,
      totalRevenue: totalRev,
      guests: daySummary.guests || 0,
      ticketsSold: daySummary.ticketsSold || 0
    });

    state.day += 1;
    state.exp += 1;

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
    buySupply,
    rentDrama,
    setScheduleSlot,
    canOpenToday,
    canMakeMenuItem,
    consumeMenuItem,
    finishDay
  };
})(window);
