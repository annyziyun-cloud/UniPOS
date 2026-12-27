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
