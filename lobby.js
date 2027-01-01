// lobby.js
const MAP_SPOTS = [
  {
    id: 'retail',
    icon: './assets/map/icon-store.png',
    path: './modules/retail/shop.html',
    left: '15%',
    top: '25.5%',
    width: '19.5%'
  },
  {
    id: 'ticketing',
    icon: './assets/map/icon-theater.png',
    path: './modules/theater/theater.html',
    left: '41.5%',
    top: '28%',
    width: '23.5%'
  },
  {
    id: 'booking',
    icon: './assets/map/icon-salon.png',
    path: './modules/booking/shop.html',
    left: '64%',
    top: '20.5%',
    width: '18%'
  },
  {
    id: 'rental',
    icon: './assets/map/icon-rentals.png',
    path: './modules/rental/shop.html',
    left: '85.5%',
    top: '30%',
    width: '20.5%'
  },
  {
    id: 'pawn',
    icon: './assets/map/icon-appraise.png',
    path: './modules/pawn/shop.html',
    left: '19.5%',
    top: '61%',
    width: '22%'
  },
  {
    id: 'arcade',
    icon: './assets/map/icon-arcade.png',
    path: './modules/arcade/shop.html',
    left: '51.5%',
    top: '72.5%',
    width: '27%'
  }
];

const READY_MODULES = ['retail', 'ticketing'];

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

      // 地圖上不顯示文字，僅保留建築圖標
      btn.innerHTML = `
        <img src="${spot.icon}" alt="${labelText}" class="map-pin-img" />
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

    if (READY_MODULES.includes(selectedSpot.id)) {
      UniTransition.navigateTo(selectedSpot.path, { keepBgm: false });
      return;
    }

    alert(`即將進入【${t(`${selectedSpot.id}_name`)}】（遊戲頁面尚未建立）`);
    closeModal();
  });
});
