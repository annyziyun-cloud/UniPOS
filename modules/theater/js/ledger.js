// modules/theater/js/ledger.js
document.addEventListener('DOMContentLoaded', () => {
  // ================================
  // 常數：劇院等級稱號與 8 項里程碑
  // ================================
  const EXP_PER_LEVEL = 100;
  const GLOBAL_GEMS_KEY = 'uni_open_global_gems';
  const PAGE_FLIP_SFX = '../../assets/audio/sfx-paperbag.mp3';
  const STAMP_IMG = '../../assets/theater/icon-stamp.png';
  const THEATER_ICON_IMG = '../../assets/map/icon-theater.png';

  const LEVEL_TIERS = [
    { level: 1, title: '街角戲院',   reqExp: 0,   gemReward: 0, desc: '初始稱號' },
    { level: 2, title: '流行放映室', reqExp: 100, gemReward: 2, desc: '累積 100 EXP 解鎖' },
    { level: 3, title: '星光劇院',   reqExp: 200, gemReward: 2, desc: '累積 200 EXP 解鎖' },
    { level: 4, title: '皇家戲院',   reqExp: 300, gemReward: 2, desc: '累積 300 EXP 解鎖' },
    { level: 5, title: '傳奇劇院',   reqExp: 400, gemReward: 2, desc: '累積 400 EXP 解鎖' }
  ];

  const MILESTONES = [
    {
      id: 'first_day',
      title: '首映之夜',
      desc: '完成第 1 天劇院營業',
      target: 1,
      gold: 50,
      exp: 15,
      getValue: (s) => s.daysOperated
    },
    {
      id: 'tickets_150',
      title: '熱門劇院',
      desc: '累計售出 150 張電影票',
      target: 150,
      gold: 100,
      exp: 35,
      getValue: (s) => s.totalTicketsSold
    },
    {
      id: 'sold_out_10',
      title: '座無虛席',
      desc: '累計 10 場劇目場次客滿（24 / 24 席）',
      target: 10,
      gold: 300,
      exp: 80,
      getValue: (s) => s.soldOutShows
    },
    {
      id: 'popcorn_40',
      title: '爆米花大師',
      desc: '累計出餐 40 桶爆米花',
      target: 40,
      gold: 120,
      exp: 55,
      getValue: (s) => s.totalPopcornSold
    },
    {
      id: 'drinks_40',
      title: '特調飲品師',
      desc: '累計出餐 40 杯飲料',
      target: 40,
      gold: 120,
      exp: 55,
      getValue: (s) => s.totalDrinksSold
    },
    {
      id: 'perfect_kitchen_15',
      title: '準時開演',
      desc: '累計 15 天在 15:00 前完成所有出餐（無超時扣款）',
      target: 15,
      gold: 250,
      exp: 70,
      getValue: (s) => s.perfectKitchenDays
    },
    {
      id: 'rented_6',
      title: '百變片單',
      desc: '累計租借過 6 部不同的劇目',
      target: 6,
      gold: 200,
      exp: 55,
      getValue: (s) => (Array.isArray(s.rentedDramaIds) ? s.rentedDramaIds.length : 0)
    },
    {
      id: 'daily_1000',
      title: '黃金檔期',
      desc: '單日淨收入突破 1000 G',
      target: 1000,
      gold: 350,
      exp: 80,
      getValue: (s) => s.maxDailyRevenue
    }
  ];

  // ================================
  // DOM 元件
  // ================================
  const hudMoneyEl = document.getElementById('hud-money');
  const hudGemsEl = document.getElementById('hud-gems');
  const pageLeftEl = document.getElementById('page-left');
  const pageRightEl = document.getElementById('page-right');
  const flipSheetEl = document.getElementById('flip-sheet');
  const btnPrev = document.getElementById('btn-prev-page');
  const btnNext = document.getElementById('btn-next-page');
  const pageIndicatorEl = document.getElementById('page-indicator');
  const toastEl = document.getElementById('ledger-toast');

  // ================================
  // 工具函式
  // ================================
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getGlobalGems() {
    if (window.UniStorage && typeof UniStorage.getGems === 'function') {
      return UniStorage.getGems();
    }
    const raw = localStorage.getItem(GLOBAL_GEMS_KEY);
    if (raw === null) {
      localStorage.setItem(GLOBAL_GEMS_KEY, '1');
      return 1;
    }
    return Math.max(0, Number(raw) || 0);
  }

  function addGlobalGems(amount) {
    if (window.UniStorage && typeof UniStorage.addGems === 'function') {
      return UniStorage.addGems(amount);
    }
    const next = getGlobalGems() + amount;
    localStorage.setItem(GLOBAL_GEMS_KEY, String(next));
    return next;
  }

  function getOwnerName(currentState) {
    if (currentState.ownerName) return currentState.ownerName;
    if (window.UniStorage) {
      if (typeof UniStorage.getPlayerName === 'function') {
        const name = UniStorage.getPlayerName();
        if (name) return name;
      }
      if (typeof UniStorage.getProfile === 'function') {
        const profile = UniStorage.getProfile();
        if (profile) {
          const name = profile.ownerName || profile.playerName || profile.name;
          if (name) return name;
        }
      }
    }
    return '劇院館長';
  }

  // ================================
  // 帳本資料初始化與向下相容
  // ================================
  const state = TheaterStore.getState();

  function ensureLedgerState() {
    if (!Array.isArray(state.ledger)) state.ledger = [];
    if (typeof state.exp !== 'number') state.exp = 0;
    if (!Array.isArray(state.claimedMilestones)) state.claimedMilestones = [];
    if (!Array.isArray(state.claimedLevels)) state.claimedLevels = [1];
    if (!state.stats || typeof state.stats !== 'object') state.stats = {};

    // 自動把目前正在排片中的劇目也納入已租借清單
    const rentedSet = new Set(Array.isArray(state.stats.rentedDramaIds) ? state.stats.rentedDramaIds : []);
    if (typeof TheaterStore.getActiveShows === 'function') {
      TheaterStore.getActiveShows().forEach((s) => {
        if (s && s.drama && s.drama.id) rentedSet.add(s.drama.id);
      });
    }

    state.stats = {
      daysOperated: state.stats.daysOperated || 0,
      totalGuests: state.stats.totalGuests || 0,
      totalTicketsSold: state.stats.totalTicketsSold || 0,
      totalPopcornSold: state.stats.totalPopcornSold || 0,
      totalDrinksSold: state.stats.totalDrinksSold || 0,
      soldOutShows: state.stats.soldOutShows || 0,
      perfectKitchenDays: state.stats.perfectKitchenDays || 0,
      rentedDramaIds: [...rentedSet],
      totalRevenue: state.stats.totalRevenue || 0,
      maxDailyRevenue: state.stats.maxDailyRevenue || 0
    };
  }

  ensureLedgerState();

  // ================================
  // 音效與提示
  // ================================
  let stampAudioCtx = null;
  let toastTimer = null;
  const pageFlipAudio = new Audio(PAGE_FLIP_SFX);
  pageFlipAudio.preload = 'auto';

  function getSfxVolume() {
    const settings = window.UniStorage && UniStorage.getSettings ? UniStorage.getSettings() : null;
    if (settings && typeof settings.volume === 'number') {
      return Math.max(0, Math.min(1, settings.volume));
    }
    return 0.7;
  }

  function playPageFlipSfx() {
    try {
      pageFlipAudio.pause();
      pageFlipAudio.volume = getSfxVolume();
      const startPlay = () => {
        pageFlipAudio.currentTime = pageFlipAudio.duration > 0.35 ? 0.35 : 0;
        pageFlipAudio.play().catch(() => {});
      };
      if (pageFlipAudio.readyState >= 1) startPlay();
      else {
        pageFlipAudio.addEventListener('loadedmetadata', startPlay, { once: true });
        pageFlipAudio.load();
      }
    } catch (_) {}
  }

  function playStampSfx() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!stampAudioCtx) stampAudioCtx = new AudioCtx();
      if (stampAudioCtx.state === 'suspended') stampAudioCtx.resume();

      const now = stampAudioCtx.currentTime;
      const osc = stampAudioCtx.createOscillator();
      const gain = stampAudioCtx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.11);

      gain.gain.setValueAtTime(getSfxVolume() * 0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(stampAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch (_) {}
  }

  function showToast(msg) {
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2200);
  }

  // ================================
  // 等級計算與 HUD 更新
  // ================================
  function getCurrentLevelInfo() {
    const level = Math.min(5, Math.floor(state.exp / EXP_PER_LEVEL) + 1);
    const tier = LEVEL_TIERS[level - 1];
    const isMax = level >= 5;
    const currentExpInLevel = isMax ? EXP_PER_LEVEL : state.exp % EXP_PER_LEVEL;
    const pct = Math.min(100, (currentExpInLevel / EXP_PER_LEVEL) * 100);
    return { level, tier, isMax, currentExpInLevel, pct };
  }

  function updateHud() {
    hudMoneyEl.textContent = `${state.money || 0} G`;
    hudGemsEl.textContent = String(getGlobalGems());
  }

  // ================================
  // 頁面渲染（共 3 跨頁）
  // ================================
  let currentSpread = 0;
  let isFlipping = false;
  let justStampedId = null;

  function renderCurrentSpread() {
    updateHud();
    pageIndicatorEl.textContent = `${currentSpread + 1} / 3`;
    btnPrev.disabled = currentSpread === 0;
    btnNext.disabled = currentSpread === 2;

    if (currentSpread === 0) renderSpreadOne();
    else if (currentSpread === 1) renderSpreadTwo();
    else renderSpreadThree();
  }

  // 第 1 跨頁：左＝劇院檔案／右＝稱號進度
  function renderSpreadOne() {
    const info = getCurrentLevelInfo();
    const theaterName = escapeHtml(state.theaterName || state.shopName || '復古小鎮劇院');
    const ownerName = escapeHtml(getOwnerName(state));

    pageLeftEl.innerHTML = `
      <h2 class="page-heading">劇院檔案</h2>
      <div class="shop-profile-card">
        <img src="${THEATER_ICON_IMG}" alt="劇院外觀" class="shop-exterior-img" />

        <div class="shop-identity">
          <div class="shop-display-name">${theaterName}</div>
          <div class="shop-owner-name">館長：${ownerName}</div>
        </div>

        <div class="shop-level-badge">Lv.${info.tier.level}・${info.tier.title}</div>

        <div class="exp-box">
          <div class="exp-label-row">
            <span>經驗值進度</span>
            <span>${info.isMax ? 'MAX (400+ EXP)' : `${info.currentExpInLevel} / ${EXP_PER_LEVEL} EXP`}</span>
          </div>
          <div class="exp-bar-track">
            <div class="exp-bar-fill" style="width: ${info.pct}%"></div>
          </div>
        </div>

        <p class="shop-tip">
          每完成一日營業 +1 EXP<br />
          達成劇院里程碑可獲得大量金幣與經驗值！
        </p>
      </div>
    `;

    const tiersHtml = LEVEL_TIERS.map((t) => {
      const unlocked = state.exp >= t.reqExp;
      const claimed = state.claimedLevels.includes(t.level);
      const isCurrent = info.level === t.level;

      let rightHtml = '';
      if (t.level === 1) {
        rightHtml = '<span class="tier-status is-done">初始解鎖</span>';
      } else if (unlocked && !claimed) {
        rightHtml = `<button type="button" class="tier-claim-btn" data-claim-level="${t.level}">領取 +${t.gemReward} 💎</button>`;
      } else if (claimed) {
        rightHtml = `<span class="tier-status is-done">已領 +${t.gemReward} 💎</span>`;
      } else {
        rightHtml = `<span class="tier-status">未解鎖 (+${t.gemReward} 💎)</span>`;
      }

      return `
        <div class="tier-row ${isCurrent ? 'is-current' : ''} ${!unlocked ? 'is-locked' : ''}">
          <div class="tier-info">
            <span class="tier-name">Lv.${t.level} ${t.title}</span>
            <span class="tier-req">${t.desc}</span>
          </div>
          ${rightHtml}
        </div>
      `;
    }).join('');

    pageRightEl.innerHTML = `
      <h2 class="page-heading">稱號進度</h2>
      <div class="tier-list">${tiersHtml}</div>
    `;

    pageRightEl.querySelectorAll('[data-claim-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lv = Number(btn.dataset.claimLevel);
        const tier = LEVEL_TIERS.find((t) => t.level === lv);
        if (!tier || state.claimedLevels.includes(lv)) return;

        state.claimedLevels.push(lv);
        addGlobalGems(tier.gemReward);
        TheaterStore.saveState(state);

        playStampSfx();
        showToast(`晉升「${tier.title}」！獲得 ${tier.gemReward} 顆寶石 💎`);
        renderCurrentSpread();
      });
    });
  }

  // 第 2 跨頁：左＝里程碑 1~4／右＝里程碑 5~8
  function buildMilestoneCards(list) {
    return list.map((m) => {
      const val = m.getValue(state.stats);
      const reached = val >= m.target;
      const claimed = state.claimedMilestones.includes(m.id);
      const claimable = reached && !claimed;
      const showVal = Math.min(val, m.target);

      return `
        <div class="milestone-card ${claimable ? 'is-claimable' : ''}" data-milestone-id="${m.id}">
          <div class="milestone-top">
            <span class="milestone-title">${m.title}</span>
            <span class="milestone-progress">${showVal} / ${m.target}</span>
          </div>
          <div class="milestone-desc">${m.desc}</div>
          <div class="milestone-reward">
            獎勵：+${m.gold} G、+${m.exp} EXP
            ${claimable ? '<span class="milestone-cta">▸ 點擊蓋章領獎</span>' : ''}
          </div>
          ${claimed ? `<img src="${STAMP_IMG}" alt="CLEAR" class="stamp-img ${justStampedId === m.id ? 'is-just-stamped' : ''}" />` : ''}
        </div>
      `;
    }).join('');
  }

  function renderSpreadTwo() {
    pageLeftEl.innerHTML = `
      <h2 class="page-heading">劇院里程碑（一）</h2>
      <div class="milestone-list">${buildMilestoneCards(MILESTONES.slice(0, 4))}</div>
    `;

    pageRightEl.innerHTML = `
      <h2 class="page-heading">劇院里程碑（二）</h2>
      <div class="milestone-list">${buildMilestoneCards(MILESTONES.slice(4, 8))}</div>
    `;

    justStampedId = null;

    document.querySelectorAll('.milestone-card.is-claimable').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.milestoneId;
        const m = MILESTONES.find((item) => item.id === id);
        if (!m || state.claimedMilestones.includes(id)) return;

        state.claimedMilestones.push(id);
        state.money = (state.money || 0) + m.gold;
        state.exp += m.exp;
        TheaterStore.saveState(state);

        justStampedId = id;
        playStampSfx();
        showToast(`達成「${m.title}」！獲得 +${m.gold} G、+${m.exp} EXP`);
        renderCurrentSpread();
      });
    });
  }

  // 第 3 跨頁：左＝經營數據統計／右＝近期營業紀錄
  function renderSpreadThree() {
    const s = state.stats;

    pageLeftEl.innerHTML = `
      <h2 class="page-heading">經營數據統計</h2>
      <ul class="stats-list">
        <li class="stat-row"><span class="stat-label">累計營業天數</span><span class="stat-value">${s.daysOperated} 天</span></li>
        <li class="stat-row"><span class="stat-label">累計接待組數</span><span class="stat-value">${s.totalGuests} 組</span></li>
        <li class="stat-row"><span class="stat-label">累計售出票券</span><span class="stat-value">${s.totalTicketsSold} 張</span></li>
        <li class="stat-row"><span class="stat-label">累計出餐爆米花</span><span class="stat-value">${s.totalPopcornSold} 桶</span></li>
        <li class="stat-row"><span class="stat-label">累計出餐飲料</span><span class="stat-value">${s.totalDrinksSold} 杯</span></li>
        <li class="stat-row"><span class="stat-label">準時出餐天數</span><span class="stat-value">${s.perfectKitchenDays} 天</span></li>
        <li class="stat-row"><span class="stat-label">累計總營收</span><span class="stat-value">${s.totalRevenue} G</span></li>
        <li class="stat-row"><span class="stat-label">最高單日淨收入</span><span class="stat-value">${s.maxDailyRevenue} G</span></li>
      </ul>
    `;

    const recentLogs = [...state.ledger].reverse().slice(0, 12);
    if (recentLogs.length === 0) {
      pageRightEl.innerHTML = `
        <h2 class="page-heading">近期營業紀錄</h2>
        <div class="empty-note">目前還沒有營業紀錄喔。<br />快安排劇目迎接第一批觀眾吧！</div>
      `;
    } else {
      const logHtml = recentLogs.map((log) => {
        const dayLabel = `第 ${log.day || '?'} 天`;
        const netSign = (log.netTotal || 0) >= 0 ? '+' : '';
        const penaltyText = log.penaltyTotal > 0
          ? `<span class="tx-penalty">（超時扣款 -${log.penaltyTotal} G）</span>`
          : '';
        return `
          <li class="tx-item">
            <div class="tx-head">
              <span>${dayLabel}・接待 ${log.guests || 0} 組</span>
              <span>${netSign}${log.netTotal || 0} G</span>
            </div>
            <div class="tx-items-text">
              售票 ${log.ticketsSold || 0} 張（+${log.ticketRevenue || 0} G）／
              餐飲 +${log.foodRevenue || 0} G ${penaltyText}
            </div>
          </li>
        `;
      }).join('');

      pageRightEl.innerHTML = `
        <h2 class="page-heading">近期營業紀錄</h2>
        <ul class="tx-list">${logHtml}</ul>
      `;
    }
  }

  // ================================
  // 3D 翻頁控制
  // ================================
  function turnPage(direction) {
    if (isFlipping) return;
    const nextSpread = currentSpread + direction;
    if (nextSpread < 0 || nextSpread > 2) return;

    isFlipping = true;
    playPageFlipSfx();

    pageLeftEl.classList.add('is-fading');
    pageRightEl.classList.add('is-fading');

    flipSheetEl.className = `flip-sheet ${direction > 0 ? 'flip-next' : 'flip-prev'}`;
    flipSheetEl.hidden = false;

    setTimeout(() => {
      currentSpread = nextSpread;
      renderCurrentSpread();
      pageLeftEl.classList.remove('is-fading');
      pageRightEl.classList.remove('is-fading');
    }, 240);

    setTimeout(() => {
      flipSheetEl.hidden = true;
      flipSheetEl.className = 'flip-sheet';
      isFlipping = false;
    }, 480);
  }

  btnPrev.addEventListener('click', () => turnPage(-1));
  btnNext.addEventListener('click', () => turnPage(1));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') turnPage(-1);
    if (e.key === 'ArrowRight') turnPage(1);
  });

  renderCurrentSpread();
});
