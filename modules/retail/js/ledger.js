// modules/retail/js/ledger.js
document.addEventListener('DOMContentLoaded', () => {
  // ================================
  // 常數：等級稱號與店長里程碑
  // ================================
  const EXP_PER_LEVEL = 100;
  const GLOBAL_GEMS_KEY = 'uni_open_global_gems';
  const PAGE_FLIP_SFX = '../../assets/audio/sfx-paperbag.mp3';
  const STAMP_IMG = '../../assets/store/icon-stamp.png';
  const STORE_ICON_IMG = '../../assets/map/icon-store.png';

  const LEVEL_TIERS = [
    { level: 1, title: '見習小舖',   reqExp: 0,   gemReward: 0, desc: '初始稱號（開場附贈 1 顆寶石）' },
    { level: 2, title: '新興雜貨舖', reqExp: 100, gemReward: 2, desc: '累積 100 EXP 解鎖' },
    { level: 3, title: '人氣工坊',   reqExp: 200, gemReward: 2, desc: '累積 200 EXP 解鎖' },
    { level: 4, title: '口碑名店',   reqExp: 300, gemReward: 2, desc: '累積 300 EXP 解鎖' },
    { level: 5, title: '傳奇商行',   reqExp: 400, gemReward: 2, desc: '累積 400 EXP 解鎖' }
  ];

  const MILESTONES = [
    {
      id: 'first_sale',
      title: '開張大吉',
      desc: '完成人生第 1 筆交易',
      target: 1,
      gold: 20,
      exp: 15,
      getValue: (s) => s.totalCustomers
    },
    {
      id: 'customers_10',
      title: '小本生意',
      desc: '累計接待滿 10 位客人',
      target: 10,
      gold: 50,
      exp: 30,
      getValue: (s) => s.totalCustomers
    },
    {
      id: 'customers_30',
      title: '門庭若市',
      desc: '累計接待滿 30 位客人',
      target: 30,
      gold: 300,
      exp: 80,
      getValue: (s) => s.totalCustomers
    },
    {
      id: 'big_order_200',
      title: '大戶光臨',
      desc: '單筆結帳金額達到 200 G 以上',
      target: 200,
      gold: 80,
      exp: 80,
      getValue: (s) => s.maxSingleOrder
    },
    {
      id: 'bags_50',
      title: '紙袋推廣員',
      desc: '累計賣出 50 個牛皮紙袋',
      target: 50,
      gold: 80,
      exp: 80,
      getValue: (s) => s.totalBags
    },
    {
      id: 'wraps_30',
      title: '緞帶魔術師',
      desc: '累計完成 30 次禮物包裝',
      target: 30,
      gold: 80,
      exp: 50,
      getValue: (s) => s.totalWraps
    },
    {
      id: 'perfect_50',
      title: '零失誤店長',
      desc: '連續接待 50 位客人全程無任何錯誤提示',
      target: 50,
      gold: 500,
      exp: 30,
      getValue: (s) => s.bestPerfectStreak
    },
    {
      id: 'daily_1000',
      title: '黃金時段',
      desc: '單日營業額突破 1000 G',
      target: 1000,
      gold: 300,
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
  // 工具函式：文字安全跳脫與玩家資料讀取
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
      localStorage.setItem(GLOBAL_GEMS_KEY, '1'); // 初始贈送 1 顆寶石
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
    return '見習店長';
  }

  // ================================
  // 帳本資料初始化
  // ================================
  const state = RetailStore.getState();

  function ensureLedgerState() {
    if (!Array.isArray(state.ledger)) state.ledger = [];
    if (typeof state.exp !== 'number') state.exp = 0;
    if (!Array.isArray(state.claimedMilestones)) state.claimedMilestones = [];
    if (!Array.isArray(state.claimedLevels)) state.claimedLevels = [1];
    if (!state.stats || typeof state.stats !== 'object') state.stats = {};

    const ledgerCount = state.ledger.length;
    const ledgerRevenue = state.ledger.reduce((sum, tx) => sum + (tx.total || 0), 0);
    const ledgerMaxOrder = state.ledger.reduce((max, tx) => Math.max(max, tx.total || 0), 0);

    state.stats = {
      daysOperated: state.stats.daysOperated || 0,
      totalCustomers: Math.max(state.stats.totalCustomers || 0, ledgerCount),
      totalRevenue: Math.max(state.stats.totalRevenue || 0, ledgerRevenue),
      maxSingleOrder: Math.max(state.stats.maxSingleOrder || 0, ledgerMaxOrder),
      maxDailyRevenue: state.stats.maxDailyRevenue || 0,
      totalBags: state.stats.totalBags || 0,
      totalWraps: state.stats.totalWraps || 0,
      currentPerfectStreak: state.stats.currentPerfectStreak || 0,
      bestPerfectStreak: state.stats.bestPerfectStreak || 0
    };
  }

  ensureLedgerState();

  // ================================
  // 音效與提示（預載翻頁音效減少延遲）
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

  // 翻頁音效：剪掉前面 0.35 秒空白後播放
  function playPageFlipSfx() {
    try {
      pageFlipAudio.pause();
      pageFlipAudio.volume = getSfxVolume();
      const startPlay = () => {
        pageFlipAudio.currentTime = pageFlipAudio.duration > 0.35 ? 0.35 : 0;
        pageFlipAudio.play().catch(() => {});
      };

      if (pageFlipAudio.readyState >= 1) {
        startPlay();
      } else {
        pageFlipAudio.addEventListener('loadedmetadata', startPlay, { once: true });
        pageFlipAudio.load();
      }
    } catch (_) {}
  }

  // 蓋章低沉音效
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
  let currentSpread = 0; // 0, 1, 2
  let isFlipping = false;
  let justStampedId = null;

  function renderCurrentSpread() {
    updateHud();
    pageIndicatorEl.textContent = `${currentSpread + 1} / 3`;
    btnPrev.disabled = currentSpread === 0;
    btnNext.disabled = currentSpread === 2;

    if (currentSpread === 0) {
      renderSpreadOne();
    } else if (currentSpread === 1) {
      renderSpreadTwo();
    } else {
      renderSpreadThree();
    }
  }

  // 第 1 跨頁：左＝店鋪檔案（外觀圖、店名／店主、等級）／右＝稱號進度
  function renderSpreadOne() {
    const info = getCurrentLevelInfo();
    const shopName = escapeHtml(state.shopName || '魔藥雜貨舖');
    const ownerName = escapeHtml(getOwnerName(state));

    pageLeftEl.innerHTML = `
      <h2 class="page-heading">店鋪檔案</h2>
      <div class="shop-profile-card">
        <img src="${STORE_ICON_IMG}" alt="店鋪外觀" class="shop-exterior-img" />

        <div class="shop-identity">
          <div class="shop-display-name">${shopName}</div>
          <div class="shop-owner-name">店主：${ownerName}</div>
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
          達成里程碑可獲得大量金幣與經驗值！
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
        RetailStore.saveState(state);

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
      <h2 class="page-heading">店長里程碑（一）</h2>
      <div class="milestone-list">${buildMilestoneCards(MILESTONES.slice(0, 4))}</div>
    `;

    pageRightEl.innerHTML = `
      <h2 class="page-heading">店長里程碑（二）</h2>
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
        RetailStore.saveState(state);

        justStampedId = id;
        playStampSfx();
        showToast(`達成「${m.title}」！獲得 +${m.gold} G、+${m.exp} EXP`);
        renderCurrentSpread();
      });
    });
  }

  // 第 3 跨頁：左＝經營數據統計／右＝近期交易明細
  function renderSpreadThree() {
    const s = state.stats;

    pageLeftEl.innerHTML = `
      <h2 class="page-heading">經營數據統計</h2>
      <ul class="stats-list">
        <li class="stat-row"><span class="stat-label">累計營業天數</span><span class="stat-value">${s.daysOperated} 天</span></li>
        <li class="stat-row"><span class="stat-label">累計接待客人</span><span class="stat-value">${s.totalCustomers} 位</span></li>
        <li class="stat-row"><span class="stat-label">累計總營業額</span><span class="stat-value">${s.totalRevenue} G</span></li>
        <li class="stat-row"><span class="stat-label">最高單日營業額</span><span class="stat-value">${s.maxDailyRevenue} G</span></li>
        <li class="stat-row"><span class="stat-label">最高單筆消費</span><span class="stat-value">${s.maxSingleOrder} G</span></li>
        <li class="stat-row"><span class="stat-label">累計售出紙袋</span><span class="stat-value">${s.totalBags} 個</span></li>
        <li class="stat-row"><span class="stat-label">累計完成包裝</span><span class="stat-value">${s.totalWraps} 次</span></li>
        <li class="stat-row"><span class="stat-label">最高零失誤連勝</span><span class="stat-value">${s.bestPerfectStreak} 位（目前 ${s.currentPerfectStreak}）</span></li>
      </ul>
    `;

    const recentTx = [...state.ledger].reverse().slice(0, 12);
    if (recentTx.length === 0) {
      pageRightEl.innerHTML = `
        <h2 class="page-heading">近期交易明細</h2>
        <div class="empty-note">目前還沒有交易紀錄喔。<br />快去收銀台迎接第一位客人吧！</div>
      `;
    } else {
      const txHtml = recentTx.map((tx) => {
        const names = (tx.items || []).map((i) => escapeHtml(i.name)).join('、');
        const time = escapeHtml(tx.time || '--:--');
        const customer = escapeHtml(tx.customer || '客人');
        return `
          <li class="tx-item">
            <div class="tx-head">
              <span>${time}・${customer}</span>
              <span>+${tx.total || 0} G</span>
            </div>
            <div class="tx-items-text">${names}</div>
          </li>
        `;
      }).join('');

      pageRightEl.innerHTML = `
        <h2 class="page-heading">近期交易明細</h2>
        <ul class="tx-list">${txHtml}</ul>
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

  // 支援鍵盤左右方向鍵翻頁
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') turnPage(-1);
    if (e.key === 'ArrowRight') turnPage(1);
  });

  // 初次載入渲染第 1 跨頁
  renderCurrentSpread();
});
