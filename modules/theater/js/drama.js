// modules/theater/js/drama.js
document.addEventListener('DOMContentLoaded', () => {
  const moneyEl = document.getElementById('hud-money');
  const btnBack = document.getElementById('btn-back');
  const slots = Array.from(document.querySelectorAll('.poster-slot'));
  const tooltipEl = document.getElementById('hover-tooltip');

  // 底部排片抽屜
  const pickerDrawer = document.getElementById('picker-drawer');
  const pickerContent = document.getElementById('picker-content');
  const btnClosePicker = document.getElementById('btn-close-picker');

  // 放映機租借彈窗
  const btnOpenRental = document.getElementById('btn-open-rental');
  const rentalOverlay = document.getElementById('rental-overlay');
  const btnPrevDrama = document.getElementById('btn-prev-drama');
  const btnNextDrama = document.getElementById('btn-next-drama');
  const rentalPoster = document.getElementById('rental-poster');
  const rentalLockMask = document.getElementById('rental-lock-mask');
  const rentalLockText = document.getElementById('rental-lock-text');
  const rentalTitle = document.getElementById('rental-title');
  const rentalStars = document.getElementById('rental-stars');
  const rentalGenre = document.getElementById('rental-genre');
  const rentalPromo = document.getElementById('rental-promo');
  const statGroup = document.getElementById('stat-group');
  const statFood = document.getElementById('stat-food');
  const statBonus = document.getElementById('stat-bonus');
  const btnRent = document.getElementById('btn-rent');

  let activeSlotIndex = null;
  let rentalIndex = 0;

  // ================================
  // 輔助工具
  // ================================
  function renderStars(count) {
    return '★'.repeat(count) + '☆'.repeat(5 - count);
  }

  function updateMoney(state) {
    moneyEl.textContent = `${state.money} G`;
  }

  function switchRentalDrama(delta) {
    const total = TheaterStore.DRAMA_CATALOG.length;
    rentalIndex = (rentalIndex + delta + total) % total;
    renderRentalPage();
  }

  // ================================
  // 1. 渲染三個排片海報框
  // ================================
  function renderWall() {
    const state = TheaterStore.getState();
    updateMoney(state);

    slots.forEach((slotEl, idx) => {
      const dramaId = state.schedule[idx];
      const drama = dramaId ? TheaterStore.getDramaById(dramaId) : null;
      const rented = dramaId ? TheaterStore.getRentedDrama(dramaId, state) : null;

      if (!drama || !rented) {
        slotEl.innerHTML = '<div class="slot-empty">+</div>';
        return;
      }

      const urgentClass = rented.daysLeft <= 1 ? ' is-urgent' : '';
      slotEl.innerHTML = `
        <img src="${drama.poster}" alt="${drama.title}" class="slot-poster-img" />
        <div class="slot-days-badge${urgentClass}">剩 ${rented.daysLeft} 天到期</div>
      `;
    });
  }

  // ================================
  // 2. 滑鼠移入海報顯示簡介小視窗
  // ================================
  function showTooltip(slotEl, drama) {
    tooltipEl.innerHTML = `
      <div class="tooltip-head">
        <span>《${drama.title}》</span>
        <span>${renderStars(drama.stars)}</span>
      </div>
      <p class="tooltip-promo">${drama.promo}</p>
    `;

    const slotIndex = Number(slotEl.dataset.slot);
    if (slotIndex === 2) {
      tooltipEl.style.left = '41%';
    } else if (slotIndex === 1) {
      tooltipEl.style.left = '57.5%';
    } else {
      tooltipEl.style.left = '35%';
    }
    tooltipEl.style.top = '30%';
    tooltipEl.classList.add('is-visible');
    tooltipEl.setAttribute('aria-hidden', 'false');
  }

  function hideTooltip() {
    tooltipEl.classList.remove('is-visible');
    tooltipEl.setAttribute('aria-hidden', 'true');
  }

  // ================================
  // 3. 底部排片選擇抽屜
  // ================================
  function openPicker(slotIndex) {
    activeSlotIndex = slotIndex;
    hideTooltip();

    const state = TheaterStore.getState();
    const validRented = state.rentedDramas.filter((r) => r.daysLeft > 0);
    const currentSlotDramaId = state.schedule[slotIndex];

    pickerContent.innerHTML = '';

    // 開局尚未租借任何劇目：顯示提示 + 前往租借按鈕
    if (validRented.length === 0) {
      pickerContent.innerHTML = `
        <div class="picker-empty-box">
          <span>目前尚未租借任何劇目</span>
          <button type="button" id="btn-empty-go-rent" class="picker-go-rent-btn">前往租借劇目</button>
        </div>
      `;
      document.getElementById('btn-empty-go-rent').addEventListener('click', () => {
        closePicker();
        openRental();
      });
    } else {
      // 列出所有已租借劇目
      validRented.forEach((rented) => {
        const drama = TheaterStore.getDramaById(rented.dramaId);
        if (!drama) return;

        const isScheduled = state.schedule.includes(drama.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `picker-item${isScheduled ? ' is-scheduled' : ''}`;
        btn.disabled = isScheduled;

        btn.innerHTML = `
          <img src="${drama.poster}" alt="${drama.title}" />
          ${isScheduled ? '<span class="picker-scheduled-tag">已上映</span>' : ''}
        `;

        if (!isScheduled) {
          btn.addEventListener('click', () => {
            TheaterStore.setScheduleSlot(activeSlotIndex, drama.id);
            renderWall();
            closePicker();
          });
        }
        pickerContent.appendChild(btn);
      });

      // 若點擊的是「已掛上海報」的欄位，提供「撤下此場海報」按鈕
      if (currentSlotDramaId) {
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'picker-remove-btn';
        removeBtn.textContent = '撤下此場海報';
        removeBtn.addEventListener('click', () => {
          TheaterStore.setScheduleSlot(activeSlotIndex, null);
          renderWall();
          closePicker();
        });
        pickerContent.appendChild(removeBtn);
      }
    }

    pickerDrawer.classList.add('is-open');
    pickerDrawer.setAttribute('aria-hidden', 'false');
  }

  function closePicker() {
    pickerDrawer.classList.remove('is-open');
    pickerDrawer.setAttribute('aria-hidden', 'true');
    activeSlotIndex = null;
  }

  // ================================
  // 4. 放映機租借彈窗
  // ================================
  function renderRentalPage() {
    const state = TheaterStore.getState();
    updateMoney(state);

    const drama = TheaterStore.DRAMA_CATALOG[rentalIndex];
    const unlocked = TheaterStore.isDramaUnlocked(drama, state);
    const rented = TheaterStore.getRentedDrama(drama.id, state);

    // 依「是否達解鎖條件」決定海報是否模糊深灰＋顯示鎖頭
    rentalPoster.src = drama.poster;
    rentalPoster.alt = drama.title;
    rentalPoster.classList.toggle('is-locked', !unlocked);
    rentalLockMask.hidden = unlocked;

    rentalTitle.textContent = `《${drama.title}》`;
    rentalStars.textContent = renderStars(drama.stars);
    rentalGenre.textContent = `（${drama.genre}）`;
    rentalPromo.textContent = drama.promo;

    // 將劇目加成拆分成獨立三行（人氣 / 餐點 / 額外品項加成）
    const bonusParts = (drama.bonusText || '').split('・').filter(Boolean);
    const statEls = [statGroup, statFood, statBonus];
    statEls.forEach((el, i) => {
      if (bonusParts[i]) {
        el.textContent = bonusParts[i];
        el.hidden = false;
      } else {
        el.textContent = '';
        el.hidden = true;
      }
    });

    if (!unlocked) {
      rentalLockText.textContent = drama.unlock.text;
      btnRent.disabled = true;
      btnRent.textContent = '未解鎖';
    } else if (rented) {
      rentalLockText.textContent = '';
      btnRent.disabled = true;
      btnRent.textContent = `已租借（剩 ${rented.daysLeft} 天）`;
    } else {
      rentalLockText.textContent = '';
      btnRent.disabled = state.money < drama.rentCost;
      btnRent.textContent = `租借（${drama.rentCost} G）`;
    }
  }

  function openRental() {
    closePicker();
    hideTooltip();
    renderRentalPage();
    rentalOverlay.classList.add('is-open');
    rentalOverlay.setAttribute('aria-hidden', 'false');
  }

  function closeRental() {
    rentalOverlay.classList.remove('is-open');
    rentalOverlay.setAttribute('aria-hidden', 'true');
  }

  // ================================
  // 5. 事件綁定
  // ================================
  slots.forEach((slotEl) => {
    const idx = Number(slotEl.dataset.slot);

    slotEl.addEventListener('click', () => openPicker(idx));

    slotEl.addEventListener('mouseenter', () => {
      const state = TheaterStore.getState();
      const dramaId = state.schedule[idx];
      if (!dramaId) return;
      const drama = TheaterStore.getDramaById(dramaId);
      if (drama) showTooltip(slotEl, drama);
    });

    slotEl.addEventListener('mouseleave', hideTooltip);
  });

  btnClosePicker.addEventListener('click', closePicker);
  btnOpenRental.addEventListener('click', openRental);
  btnPrevDrama.addEventListener('click', () => switchRentalDrama(-1));
  btnNextDrama.addEventListener('click', () => switchRentalDrama(1));

  btnRent.addEventListener('click', () => {
    const drama = TheaterStore.DRAMA_CATALOG[rentalIndex];
    const result = TheaterStore.rentDrama(drama.id);
    if (!result.ok) {
      alert(result.message);
      return;
    }
    renderRentalPage();
    renderWall();
  });

  // 鍵盤支援：租借彈窗開啟時可用左右鍵換片、Esc 關閉
  document.addEventListener('keydown', (e) => {
    if (!rentalOverlay.classList.contains('is-open')) return;
    if (e.key === 'ArrowLeft') switchRentalDrama(-1);
    else if (e.key === 'ArrowRight') switchRentalDrama(1);
    else if (e.key === 'Escape') closeRental();
  });

  // 左上角「返回」：若正在看租借彈窗，先關閉彈窗回到排片牆；否則返回劇院大廳
  btnBack.addEventListener('click', () => {
    if (rentalOverlay.classList.contains('is-open')) {
      closeRental();
      return;
    }
    if (window.UniTransition && typeof UniTransition.navigateTo === 'function') {
      UniTransition.navigateTo('./theater.html', { keepBgm: false });
    } else {
      window.location.href = './theater.html';
    }
  });

  renderWall();
});
