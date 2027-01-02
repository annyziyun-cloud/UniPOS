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
    retail_name: '雜貨舖',
    retail_tags: '掃碼結帳 · 找零銷售',
    ticketing_name: '劇院',
    ticketing_tags: '挑選位置 · 列印票根',
    booking_name: '沙龍',
    booking_tags: '安排時段 · 迎接貴賓',
    rental_name: '時光驛站',
    rental_tags: '開台計時 · 押金租借',
    pawn_name: '鑑定屋',
    pawn_tags: '鑑賞估價 · 現金收購',
    arcade_name: '遊樂場',
    arcade_tags: '兌換代幣 · 換取好禮'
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
    retail_name: 'General Store',
    retail_tags: 'Scan & Checkout',
    ticketing_name: 'Theater',
    ticketing_tags: 'Pick Seats · Print Tickets',
    booking_name: 'Salon',
    booking_tags: 'Schedule · Check-in',
    rental_name: 'Time Waystation',
    rental_tags: 'Live Timer · Rentals',
    pawn_name: 'Appraisal Shop',
    pawn_tags: 'Appraise · Buyback',
    arcade_name: 'Arcade',
    arcade_tags: 'Tokens · Prize Wall'
  }
};

function getSafeSettings() {
  return typeof UniStorage !== 'undefined'
    ? UniStorage.getSettings()
    : { volume: 80, lang: 'zh-TW' };
}

function t(key) {
  const { lang } = getSafeSettings();
  return (UniI18N[lang] && UniI18N[lang][key]) || UniI18N['zh-TW'][key] || key;
}

function applyI18n() {
  const { lang } = getSafeSettings();
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
}

// ================================
// 全站共用音效、背景音樂與轉場系統
// ================================
const UniAudio = (() => {
  const BGM_TIME_KEY = 'unipos_bgm_time';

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

  let bgm = null;

  function getNormalizedVolume() {
    const { volume } = getSafeSettings();
    return Math.min(1, Math.max(0, volume / 100));
  }

  function playSfx(type) {
    const vol = getNormalizedVolume();
    if (!sounds[type] || vol <= 0) return;

    const instance = sounds[type].cloneNode();
    instance.volume = vol;
    instance.play().catch(() => {});
  }

  function initBgm() {
    const bgmMode = document.body.getAttribute('data-bgm');

    // 非封面與大廳頁面（例如各店鋪模組）自動清除秒數紀錄
    if (bgmMode !== 'main') {
      sessionStorage.removeItem(BGM_TIME_KEY);
      return;
    }

    if (bgm) return; // 避免重複建立實例

    bgm = new Audio(`${basePath}assets/audio/bg.mp3`);
    bgm.loop = true;
    bgm.preload = 'auto';
    bgm.volume = getNormalizedVolume();

    const savedTime = parseFloat(sessionStorage.getItem(BGM_TIME_KEY) || '0');

    const tryPlay = () => {
      if (savedTime > 0 && bgm.currentTime < 0.1) {
        if (!isNaN(bgm.duration) && savedTime < bgm.duration) {
          bgm.currentTime = savedTime;
        }
      }

      bgm.play().catch(() => {
        // 被瀏覽器阻擋自動播放時，於首次互動解鎖
        const unlock = () => {
          if (bgm && bgm.paused) {
            bgm.play().catch(() => {});
          }
          document.removeEventListener('pointerdown', unlock);
          document.removeEventListener('keydown', unlock);
        };
        document.addEventListener('pointerdown', unlock, { once: true });
        document.addEventListener('keydown', unlock, { once: true });
      });
    };

    if (bgm.readyState >= 1) {
      tryPlay();
    } else {
      bgm.addEventListener('loadedmetadata', tryPlay, { once: true });
    }
  }

  function updateVolume(volPercent) {
    if (bgm) {
      bgm.volume = Math.min(1, Math.max(0, volPercent / 100));
    }
  }

  function saveBgmState() {
    if (bgm && !bgm.paused) {
      sessionStorage.setItem(BGM_TIME_KEY, String(bgm.currentTime));
    }
  }

  function resetBgmState() {
    if (bgm) {
      bgm.pause();
      bgm.currentTime = 0;
    }
    sessionStorage.removeItem(BGM_TIME_KEY);
  }

  return {
    playHover: () => playSfx('hover'),
    playClick: () => playSfx('click'),
    initBgm,
    updateVolume,
    saveBgmState,
    resetBgmState
  };
})();

// 頁面淡入淡出轉場控制
const UniTransition = (() => {
  const DURATION = 380;
  let isNavigating = false;

  function getOverlay() {
    let overlay = document.getElementById('page-transition');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'page-transition';
      overlay.className = 'page-transition-overlay is-hidden';
      document.body.appendChild(overlay);
    }
    return overlay;
  }

  function fadeIn() {
    isNavigating = false;
    const overlay = getOverlay();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        overlay.classList.add('is-hidden');
      });
    });
  }

  function navigateTo(url, { keepBgm = true } = {}) {
    if (isNavigating) return;
    isNavigating = true;

    const overlay = getOverlay();
    overlay.classList.remove('is-hidden');

    if (!keepBgm) {
      UniAudio.resetBgmState();
    }

    setTimeout(() => {
      if (keepBgm) {
        UniAudio.saveBgmState();
      }
      window.location.href = url;
    }, DURATION);
  }

  return { fadeIn, navigateTo };
})();

// 離開頁面時自動存下 BGM 秒數（支援瀏覽器返回／前進鍵）
window.addEventListener('pagehide', () => {
  if (document.body.getAttribute('data-bgm') === 'main') {
    UniAudio.saveBgmState();
  }
});

// 處理瀏覽器快取返回，避免停留在遮罩畫面
window.addEventListener('pageshow', () => {
  UniTransition.fadeIn();
});

// 全站自動綁定初始化、按鍵音效與連結轉場
document.addEventListener('DOMContentLoaded', () => {
  UniTransition.fadeIn();
  UniAudio.initBgm();

  const INTERACTIVE_SELECTOR = 'button, a, .btn, .module-card:not(.is-placeholder), [data-sfx]';
  let currentHoverEl = null;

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
      const isEnteringModule = link.getAttribute('href').includes('modules/');
      UniTransition.navigateTo(link.href, { keepBgm: !isEnteringModule });
    }
  });
});

// 共用：計算客人合理支付金額（避開 150/250，導入 500/1000 讓 100G 找零派上用場）
window.UniPosUtils = {
  calculateCustomerPayment(total) {
    const candidates = [];
    const next100 = Math.ceil(total / 100) * 100;

    if (total <= 50) {
      candidates.push(50, 100, 500);
    } else if (total < 500) {
      candidates.push(next100, 500);
      if (total >= 200) candidates.push(1000);
    } else if (total < 1000) {
      candidates.push(next100, 1000);
    } else {
      const next500 = Math.ceil(total / 500) * 500;
      const next1000 = Math.ceil(total / 1000) * 1000;
      candidates.push(next100, next500, next1000);
    }

    const unique = [...new Set(candidates.filter((val) => val >= total))];
    return unique[Math.floor(Math.random() * unique.length)];
  }
};
