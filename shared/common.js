// shared/common.js
const UniI18N = {
  'zh-TW': {
    // 封面
    startGame: '開始遊戲',
    settings: '設定',
    settingsTitle: '系統設定',
    volume: '音量大小',
    language: '語言',
    close: '關閉',
    clickToStart: '點擊標題開始遊戲。',
    // 大廳
    statusPreparing: '準備中',
    statusOpen: '營業中',
    comingSoon: '＋ 敬請期待',
    comingSoonDesc: '更多有趣業態開發中',
    confirmNewGameMsg: '確認開始新遊戲嗎？',
    yes: '是',
    no: '否',
    back: '← 返回',
    // 六大模組
    retail_name: '一般零售',
    retail_tags: '條碼結帳、找零收銀',
    ticketing_name: '場次選位票務',
    ticketing_tags: '劃位選座、票券列印',
    booking_name: '預約服務',
    booking_tags: '時段排程、顧客報到',
    rental_name: '計時與租借制',
    rental_tags: '開台計時、押金管理',
    pawn_name: '二手收購 / 典當行',
    pawn_tags: '估價折數、反向收銀',
    arcade_name: '遊樂場代幣 / 儲值機',
    arcade_tags: '現金換幣、點數兌換'
  },
  'en': {
    // Cover
    startGame: 'Start Game',
    settings: 'Settings',
    settingsTitle: 'Settings',
    volume: 'Volume',
    language: 'Language',
    close: 'Close',
    clickToStart: 'Click the title to start.',
    // Lobby
    statusPreparing: 'Preparing',
    statusOpen: 'Open',
    comingSoon: '+ Coming Soon',
    comingSoonDesc: 'More shops in development',
    confirmNewGameMsg: 'Start a new game?',
    yes: 'Yes',
    no: 'No',
    back: '← Back',
    // 6 Modules
    retail_name: 'General Retail',
    retail_tags: 'Barcode Scan, Cash Register',
    ticketing_name: 'Seat Ticketing',
    ticketing_tags: 'Seat Selection, Ticket Print',
    booking_name: 'Booking Service',
    booking_tags: 'Time Slots, Check-in',
    rental_name: 'Time & Rental',
    rental_tags: 'Live Timer, Deposit',
    pawn_name: 'Pawn & Buyback',
    pawn_tags: 'Appraisal, Reverse POS',
    arcade_name: 'Arcade & Top-up',
    arcade_tags: 'Token Exchange, Rewards'
  }
};

function t(key) {
  const { lang } = UniStorage.getSettings();
  return (UniI18N[lang] && UniI18N[lang][key]) || UniI18N['zh-TW'][key] || key;
}

function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
}

// ================================
// 全站共用按鍵音效系統（UniAudio）
// ================================
const UniAudio = (() => {
  // 自動偵測根目錄路徑，確保未來在 modules/<id>/ 子資料夾內也能正確讀到音效
  function getBasePath() {
    const script = document.querySelector('script[src*="shared/common.js"]');
    return script ? script.getAttribute('src').replace(/shared\/common\.js.*$/, '') : './';
  }

  const basePath = getBasePath();
  const sounds = {
    hover: new Audio(`${basePath}assets/audio/sfx-hover.mp3`),
    click: new Audio(`${basePath}assets/audio/sfx-click.mp3`)
  };

  Object.values(sounds).forEach((audio) => {
    audio.preload = 'auto';
  });

  function play(type) {
    const { volume } = UniStorage.getSettings();
    if (!sounds[type] || volume <= 0) return;

    // 複製節點播放，避免快速滑過多個按鈕時音效被中斷
    const instance = sounds[type].cloneNode();
    instance.volume = Math.min(1, Math.max(0, volume / 100));
    instance.play().catch(() => {
      // 忽略瀏覽器在首次互動前阻擋自動播放的提示
    });
  }

  return {
    playHover: () => play('hover'),
    playClick: () => play('click')
  };
})();

// 全站自動綁定所有按鈕、連結與可點擊卡片
document.addEventListener('DOMContentLoaded', () => {
  const INTERACTIVE_SELECTOR = 'button, a, .btn, .module-card:not(.is-placeholder), [data-sfx]';
  let currentHoverEl = null;

  // 滑鼠移入播放 sfx-hover.mp3（避免在按鈕內部子元素移動時重複觸發）
  document.addEventListener('mouseover', (e) => {
    const target = e.target.closest(INTERACTIVE_SELECTOR);
    if (target && target !== currentHoverEl) {
      currentHoverEl = target;
      UniAudio.playHover();
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (!currentHoverEl) return;
    const related = e.relatedTarget;
    if (!related || !currentHoverEl.contains(related)) {
      currentHoverEl = null;
    }
  });

  // 點擊播放 sfx-click.mp3；若是跳轉頁面的連結，延遲 180ms 讓音效完整播完
  document.addEventListener('click', (e) => {
    const target = e.target.closest(INTERACTIVE_SELECTOR);
    if (!target) return;

    UniAudio.playClick();

    const link = target.closest('a[href]');
    if (
      link &&
      link.getAttribute('href') &&
      !link.getAttribute('href').startsWith('#') &&
      link.target !== '_blank' &&
      !e.metaKey && !e.ctrlKey && !e.shiftKey
    ) {
      e.preventDefault();
      const dest = link.href;
      setTimeout(() => {
        window.location.href = dest;
      }, 180);
    }
  });
});

/* 全站淡入淡出轉場遮罩（暖奶油白） */
.page-transition-overlay {
  position: fixed;
  inset: 0;
  background-color: #fcf1e3;
  z-index: 9999;
  opacity: 1;
  pointer-events: auto;
  transition: opacity 0.38s ease;
}

.page-transition-overlay.is-hidden {
  opacity: 0;
  pointer-events: none;
}
