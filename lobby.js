// lobby.js
// 座標以 16:9 地圖百分比計算，之後可視實際去背圖邊距微調 left / top / width
const MAP_SPOTS = [
  {
    id: 'retail',
    icon: './assets/map/icon-store.png',
    path: './modules/retail/shop.html',
    left: '15%',
    top: '25%',
    width: '20%'
  },
  {
    id: 'ticketing',
    icon: './assets/map/icon-theater.png',
    path: './modules/ticketing/shop.html',
    left: '41%',
    top: '28%',
    width: '24%'
  },
  {
    id: 'booking',
    icon: './assets/map/icon-salon.png',
    path: './modules/booking/shop.html',
    left: '64.5%',
    top: '20%',
    width: '19%'
  },
  {
    id: 'rental',
    icon: './assets/map/icon-rentals.png',
    path: './modules/rental/shop.html',
    left: '85.5%',
    top: '30%',
    width: '21%'
  },
  {
    id: 'pawn',
    icon: './assets/map/icon-appraise.png',
    path: './modules/pawn/shop.html',
    left: '19.5%',
    top: '62%',
    width: '23%'
  },
  {
    id: 'arcade',
    icon: './assets/map/icon-arcade.png',
    path: './modules/arcade/shop.html',
    left: '51.5%',
    top: '74%',
    width: '28%'
  }
];

document.addEventListener('DOMContentLoaded', () => {
  const pinsContainer = document.getElementById('map-pins');
  const modal = document.getElementById('confirm-modal');
  const confirmTitle = document.getElementById('confirm-title');
  const confirmMessage = document.getElementById('confirm-message');
  const btnYes = document.getElementById('btn-confirm-yes');
  const btnNo = document.getElementById('btn-confirm-no');

  let selectedSpot = null;
  let selectedEl = null;

  applyI18n();
  renderMapPins();

  function renderMapPins() {
    pinsContainer.innerHTML = '';

    MAP_SPOTS.forEach((spot) => {
      const saved = UniStorage.getModuleData(spot.id);
      const labelText = saved && saved.shopName
        ? `${saved.shopName}`
        : t(`${spot.id}_name`);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-pin';
      btn.style.left = spot.left;
      btn.style.top = spot.top;
      btn.style.width = spot.width;
      btn.setAttribute('aria-label', labelText);

      btn.innerHTML = `
        <img src="${spot.icon}" alt="${labelText}" class="map-pin-img" />
        <span class="map-pin-label">${labelText}</span>
      `;

      btn.addEventListener('click', () => selectSpot(spot, btn));
      pinsContainer.appendChild(btn);
    });
  }

  function selectSpot(spot, el) {
    // 清除前一個放大狀態
    if (selectedEl) {
      selectedEl.classList.remove('is-selected');
    }

    selectedSpot = spot;
    selectedEl = el;
    selectedEl.classList.add('is-selected');

    confirmTitle.textContent = t(`${spot.id}_name`);
    confirmMessage.textContent = t('confirmNewGameMsg');

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');

    if (selectedEl) {
      selectedEl.classList.remove('is-selected');
      selectedEl = null;
    }
    selectedSpot = null;
  }

  btnNo.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  btnYes.addEventListener('click', () => {
    if (!selectedSpot) return;

    // 之後建立各店鋪頁面後，改用下方轉場並停止主畫面音樂：
    // UniTransition.navigateTo(selectedSpot.path, { keepBgm: false });
    alert(`即將進入【${t(`${selectedSpot.id}_name`)}】（遊戲頁面尚未建立）`);
    closeModal();
  });
});
