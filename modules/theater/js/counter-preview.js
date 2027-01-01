// modules/theater/js/counter-preview.js
document.addEventListener('DOMContentLoaded', () => {
  const trayZone = document.getElementById('tray-zone');
  const toastEl = document.getElementById('counter-toast');
  const btnClearTray = document.getElementById('btn-clear-tray');
  const btnServe = document.getElementById('btn-serve');

  const ASSET_BASE = '../../assets/theater/counter/';
  const MAX_TRAY_ITEMS = 4;

  // 顯示物件圖檔對照表
  const ITEM_IMAGES = {
    popcorn_plain:   `${ASSET_BASE}sfx-popcorn.png`,
    popcorn_caramel: `${ASSET_BASE}sfx-crpopcorn.png`,
    popcorn_choco:   `${ASSET_BASE}sfx-chocpopcorn.png`,
    cup_empty:       `${ASSET_BASE}sfx-cup.png`,
    drink_black:     `${ASSET_BASE}sfx-blacktea.png`,
    drink_green:     `${ASSET_BASE}sfx-greentea.png`,
    drink_coffee:    `${ASSET_BASE}sfx-coffee.png`,
    drink_milktea:   `${ASSET_BASE}sfx-milktea.png`
  };

  // 托盤上的餐點清單（最多 4 份）
  // 結構：{ uid, category: 'popcorn' | 'drink', id: 'popcorn_plain' | ... }
  let trayItems = [];
  let uidCounter = 1;
  let toastTimer = null;

  // ================================
  // 提示訊息
  // ================================
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 1800);
  }

  // ================================
  // 托盤 4 格精準座標規則（對應 ex18 ~ ex22）
  // 飲料永遠置於爆米花前方（z-index 較高、bottom 較低）
  // ================================
  function getSlotPositions(popcornCount, drinkCount) {
    // 1. 純爆米花（1～4 桶，對應 ex19）
    if (drinkCount === 0) {
      const slots = [
        { left: 28, bottom: 24, z: 10 }, // 後左
        { left: 60, bottom: 24, z: 10 }, // 後右
        { left: 42, bottom: 12, z: 20 }, // 前左中
        { left: 75, bottom: 12, z: 20 }  // 前右
      ];
      return { popcornSlots: slots.slice(0, popcornCount), drinkSlots: [] };
    }

    // 2. 純飲料（1～4 杯，對應 ex20）
    if (popcornCount === 0) {
      const slots = [
        { left: 25, bottom: 24, z: 20 },
        { left: 41, bottom: 14, z: 25 },
        { left: 58, bottom: 24, z: 20 },
        { left: 74, bottom: 14, z: 25 }
      ];
      return { popcornSlots: [], drinkSlots: slots.slice(0, drinkCount) };
    }

    // 3. 1 爆米花 + 1~3 飲料（爆米花在後左，飲料在前排，對應 ex22）
    if (popcornCount === 1) {
      return {
        popcornSlots: [{ left: 29, bottom: 22, z: 10 }],
        drinkSlots: [
          { left: 41, bottom: 13, z: 22 },
          { left: 58, bottom: 23, z: 20 },
          { left: 74, bottom: 13, z: 22 }
        ].slice(0, drinkCount)
      };
    }

    // 4. 2 爆米花 + 1~2 飲料（2 爆米花在後排，飲料在前排，對應 ex21）
    if (popcornCount === 2) {
      return {
        popcornSlots: [
          { left: 30, bottom: 22, z: 10 },
          { left: 66, bottom: 22, z: 10 }
        ],
        drinkSlots: [
          { left: 38, bottom: 12, z: 22 },
          { left: 74, bottom: 12, z: 22 }
        ].slice(0, drinkCount)
      };
    }

    // 5. 3 爆米花 + 1 飲料（1 飲料在右下前方，對應 ex18）
    return {
      popcornSlots: [
        { left: 27, bottom: 24, z: 10 }, // 後左
        { left: 63, bottom: 24, z: 10 }, // 後右
        { left: 42, bottom: 12, z: 16 }  // 前中左
      ],
      drinkSlots: [
        { left: 74, bottom: 13, z: 25 }  // 右下前方
      ]
    };
  }

  // ================================
  // 渲染托盤
  // ================================
  function renderTray() {
    trayZone.innerHTML = '';

    const popcorns = trayItems.filter((item) => item.category === 'popcorn');
    const drinks = trayItems.filter((item) => item.category === 'drink');
    const { popcornSlots, drinkSlots } = getSlotPositions(popcorns.length, drinks.length);

    popcorns.forEach((item, idx) => {
      const pos = popcornSlots[idx];
      if (!pos) return;
      trayZone.appendChild(createTrayItemEl(item, pos));
    });

    drinks.forEach((item, idx) => {
      const pos = drinkSlots[idx];
      if (!pos) return;
      trayZone.appendChild(createTrayItemEl(item, pos));
    });
  }

  function createTrayItemEl(item, pos) {
    const wrap = document.createElement('div');
    wrap.className = `tray-item type-${item.category}`;
    wrap.style.left = `${pos.left}%`;
    wrap.style.bottom = `${pos.bottom}%`;
    wrap.style.zIndex = pos.z;
    wrap.title = '點擊可從托盤移除此品項';

    wrap.innerHTML = `<img src="${ITEM_IMAGES[item.id]}" alt="${item.id}" />`;

    // 點擊托盤上的單一品項可直接撤除（方便測試與防呆）
    wrap.addEventListener('click', () => {
      trayItems = trayItems.filter((t) => t.uid !== item.uid);
      renderTray();
    });

    return wrap;
  }

  // ================================
  // 檯面組裝互動邏輯
  // ================================
  function handleCounterAction(action) {
    if (action === 'popcorn') {
      if (trayItems.length >= MAX_TRAY_ITEMS) {
        showToast('出餐盤已滿（最多 4 份）！');
        return;
      }
      trayItems.push({ uid: uidCounter++, category: 'popcorn', id: 'popcorn_plain' });
      renderTray();
      return;
    }

    if (action === 'syrup-caramel' || action === 'syrup-choco') {
      const targetId = action === 'syrup-caramel' ? 'popcorn_caramel' : 'popcorn_choco';
      // 優先替換最後一桶「原味爆米花」，若無原味則替換最後一桶爆米花
      const popcorns = trayItems.filter((t) => t.category === 'popcorn');
      if (popcorns.length === 0) {
        showToast('請先點擊爆米花機取得原味爆米花！');
        return;
      }
      const plainTarget = [...popcorns].reverse().find((t) => t.id === 'popcorn_plain');
      const target = plainTarget || popcorns[popcorns.length - 1];
      target.id = targetId;
      renderTray();
      return;
    }

    if (action === 'cup') {
      if (trayItems.length >= MAX_TRAY_ITEMS) {
        showToast('出餐盤已滿（最多 4 份）！');
        return;
      }
      trayItems.push({ uid: uidCounter++, category: 'drink', id: 'cup_empty' });
      renderTray();
      return;
    }

    if (action.startsWith('drink-')) {
      const drinkMap = {
        'drink-black':   'drink_black',
        'drink-green':   'drink_green',
        'drink-coffee':  'drink_coffee',
        'drink-milktea': 'drink_milktea'
      };
      // 必須先點擊紙杯取得空杯才能裝飲料
      const emptyCup = trayItems.find((t) => t.id === 'cup_empty');
      if (!emptyCup) {
        showToast('請先點擊右側紙杯取得空飲料杯！');
        return;
      }
      emptyCup.id = drinkMap[action];
      renderTray();
    }
  }

  // ================================
  // 一鍵套用 5 種範例排版（ex18 ~ ex22）
  // ================================
  const PRESETS = {
    '4p': [
      { category: 'popcorn', id: 'popcorn_plain' },
      { category: 'popcorn', id: 'popcorn_caramel' },
      { category: 'popcorn', id: 'popcorn_choco' },
      { category: 'popcorn', id: 'popcorn_plain' }
    ],
    '4d': [
      { category: 'drink', id: 'drink_coffee' },
      { category: 'drink', id: 'drink_black' },
      { category: 'drink', id: 'drink_green' },
      { category: 'drink', id: 'drink_milktea' }
    ],
    '1p3d': [
      { category: 'popcorn', id: 'popcorn_plain' },
      { category: 'drink', id: 'drink_black' },
      { category: 'drink', id: 'drink_green' },
      { category: 'drink', id: 'drink_milktea' }
    ],
    '2p2d': [
      { category: 'popcorn', id: 'popcorn_plain' },
      { category: 'popcorn', id: 'popcorn_caramel' },
      { category: 'drink', id: 'drink_black' },
      { category: 'drink', id: 'drink_milktea' }
    ],
    '3p1d': [
      { category: 'popcorn', id: 'popcorn_plain' },
      { category: 'popcorn', id: 'popcorn_caramel' },
      { category: 'popcorn', id: 'popcorn_choco' },
      { category: 'drink', id: 'drink_milktea' }
    ]
  };

  // 綁定事件
  document.querySelectorAll('.counter-obj').forEach((btn) => {
    btn.addEventListener('click', () => handleCounterAction(btn.dataset.action));
  });

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const list = PRESETS[btn.dataset.preset] || [];
      trayItems = list.map((item) => ({ uid: uidCounter++, ...item }));
      renderTray();
    });
  });

  btnClearTray.addEventListener('click', () => {
    trayItems = [];
    renderTray();
  });

  btnServe.addEventListener('click', () => {
    if (trayItems.length === 0) {
      showToast('托盤上目前沒有餐點！');
      return;
    }
    if (trayItems.some((t) => t.id === 'cup_empty')) {
      showToast('還有空紙杯尚未裝入飲料！');
      return;
    }
    showToast(`預覽出餐成功（共 ${trayItems.length} 份）`);
    trayItems = [];
    renderTray();
  });
});
