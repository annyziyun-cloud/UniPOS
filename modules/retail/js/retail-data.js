// modules/retail/js/retail-data.js
const RETAIL_ITEMS = [
  // 階段一（開局解鎖）
  {
    id: 'slime1',
    name: '史萊姆酸液 - 綠',
    icon: '../../assets/store/item/icon-slime1.png',
    desc: '提煉自森林史萊姆的基礎酸液，帶著淡淡草味。無論是溶解生鏽的鎖頭，還是調和初階魔藥都很實用。',
    cost: 8,
    suggestedPrice: 15,
    unlockAt: 0
  },
  {
    id: 'slime2',
    name: '史萊姆酸液 - 棕',
    icon: '../../assets/store/item/icon-slime2.png',
    desc: '提煉自洞窟泥沼史萊姆的基礎酸液，帶著淡淡泥濘味。無論是溶解生鏽的鎖頭，還是調和初階魔藥都很實用。',
    cost: 8,
    suggestedPrice: 15,
    unlockAt: 0
  },
  {
    id: 'slime3',
    name: '史萊姆酸液 - 紫',
    icon: '../../assets/store/item/icon-slime3.png',
    desc: '提煉自攻擊型史萊姆的基礎酸液，帶著微弱麻痺特性。無論是溶解生鏽的鎖頭，還是調和初階魔藥都很實用。',
    cost: 8,
    suggestedPrice: 15,
    unlockAt: 0
  },
  {
    id: 'drug2',
    name: '薔薇藥水',
    icon: '../../assets/store/item/icon-drug2.png',
    desc: '以清晨帶露的紅薔薇花瓣熬煮而成，散發著迷人的甜香。輕啜一口能讓雙頰泛起好氣色，據說也能悄悄拉近人與人的距離。',
    cost: 12,
    suggestedPrice: 20,
    unlockAt: 0
  },
  {
    id: 'drug1',
    name: '幸運草藥水',
    icon: '../../assets/store/item/icon-drug1.png',
    desc: '封存了四葉幸運草精華的翠綠魔藥。出門冒險或抽獎前來上一瓶，或許能迎來意想不到的好運。',
    cost: 12,
    suggestedPrice: 20,
    unlockAt: 0
  },

  // 階段二（存款達 300G）
  {
    id: 'recover1',
    name: '回復藥水 - 紫',
    icon: '../../assets/store/item/icon-recover1.png',
    desc: '帶有淡雅薰衣草香氣的魔力回復液，能溫和撫平疲憊。',
    cost: 15,
    suggestedPrice: 25,
    unlockAt: 300
  },
  {
    id: 'recover2',
    name: '回復藥水 - 粉',
    icon: '../../assets/store/item/icon-recover2.png',
    desc: '帶著蜜桃甜味的體力回復藥水，喝完立刻元氣滿滿。',
    cost: 15,
    suggestedPrice: 25,
    unlockAt: 300
  },
  {
    id: 'recover3',
    name: '回復藥水 - 藍',
    icon: '../../assets/store/item/icon-recover3.png',
    desc: '清涼如山泉水的專注力回復藥水，能瞬間驅散腦中的昏沉。',
    cost: 15,
    suggestedPrice: 25,
    unlockAt: 300
  },

  // 階段三（存款達 800G）
  {
    id: 'bag1',
    name: '收納袋 - 月亮',
    icon: '../../assets/store/item/icon-bag1.png',
    desc: '繡有彎月徽記的紫色束口袋，內裡施了微弱的空間擴充魔法。',
    cost: 18,
    suggestedPrice: 30,
    unlockAt: 800
  },
  {
    id: 'bag2',
    name: '收納袋 - 星星',
    icon: '../../assets/store/item/icon-bag2.png',
    desc: '印著閃耀星辰圖案的淺藍束口袋，布料柔軟又耐磨。',
    cost: 18,
    suggestedPrice: 30,
    unlockAt: 800
  },

  // 階段四（存款達 1200G）
  {
    id: 'book1',
    name: '潮汐秘典',
    icon: '../../assets/store/item/icon-book1.png',
    desc: '記載著月亮盈虧與水元素魔法的古老手札。據說在滿月之夜翻開，書頁間還能聽見隱約的海浪聲。',
    cost: 20,
    suggestedPrice: 30,
    unlockAt: 1200
  },
  {
    id: 'book2',
    name: '祈星聖典',
    icon: '../../assets/store/item/icon-book2.png',
    desc: '收錄了星象占卜與祈福咒文的珍貴典籍。書頁在燭光下會微微發亮，是見習占星師的必備讀物。',
    cost: 24,
    suggestedPrice: 34,
    unlockAt: 1200
  },
  {
    id: 'hat1',
    name: '學徒帽 - 紫',
    icon: '../../assets/store/item/icon-hat1.png',
    desc: '經典的尖頂魔女帽，點綴著優雅的紫色緞帶蝴蝶結。',
    cost: 25,
    suggestedPrice: 45,
    unlockAt: 1200
  },
  {
    id: 'hat2',
    name: '學徒帽 - 粉',
    icon: '../../assets/store/item/icon-hat2.png',
    desc: '柔和甜美的粉橘色緞帶尖頂帽，輕便好搭又修飾臉型。',
    cost: 25,
    suggestedPrice: 45,
    unlockAt: 1200
  },
  {
    id: 'herb',
    name: '乾燥藥草',
    icon: '../../assets/store/item/icon-herb.png',
    desc: '可以丟進大鍋當作魔藥基底，也能掛在門邊淨化空間。',
    cost: 10,
    suggestedPrice: 18,
    unlockAt: 1200
  },
  {
    id: 'mushroom',
    name: '斑點蕈菇',
    icon: '../../assets/store/item/icon-mushroom.png',
    desc: '採摘自迷霧森林深處的鮮紅斑點菇，是許多魔藥不可或缺的素材。雖然可愛，但千萬別直接拿去煮湯喔。',
    cost: 6,
    suggestedPrice: 12,
    unlockAt: 1200
  },

  // 階段五（存款達 3000G）
  {
    id: 'skull',
    name: '骷髏擺飾',
    icon: '../../assets/store/item/icon-skull.png',
    desc: '長出嫩葉的古老頭骨。擺在書桌或藥櫃上，能為房間增添一絲別樣氛圍。',
    cost: 35,
    suggestedPrice: 60,
    unlockAt: 3000
  },
  {
    id: 'bat',
    name: '蝙蝠貓玩偶',
    icon: '../../assets/store/item/icon-bat.png',
    desc: '觸感軟綿綿的，雖然不會真的飛起來，但抱著它睡覺據說能趕走惡夢。',
    cost: 40,
    suggestedPrice: 70,
    unlockAt: 3000
  },

  // 階段六（存款達 8000G，右下跨 2 格）
  {
    id: 'broom',
    name: '飛行帚',
    icon: '../../assets/store/item/icon-broom.png',
    desc: '入門款掃帚。轉彎靈活好上手，非常適合在城鎮上空悠閒兜風。',
    cost: 80,
    suggestedPrice: 120,
    unlockAt: 8000,
    span: 2
  }
];

const RetailStore = {
  MAX_STOCK: 10,

  getState() {
    let data = UniStorage.getModuleData('retail');
    if (!data || typeof data.money !== 'number') {
      data = {
        shopName: (data && data.shopName) || 'XXX',
        money: 60,
        maxMoney: 60,
        inventory: {},
        shelf: [],
        ledger: []
      };
    }

    // 確保每個商品都有初始化庫存與預設售價（定價 + 5）
    RETAIL_ITEMS.forEach((item) => {
      if (!data.inventory[item.id]) {
        data.inventory[item.id] = {
          stock: 0,
          price: item.cost + 5
        };
      }
    });

    if (data.money > (data.maxMoney || 0)) {
      data.maxMoney = data.money;
    }

    UniStorage.saveModuleData('retail', data);
    return data;
  },

  saveState(data) {
    if (data.money > (data.maxMoney || 0)) {
      data.maxMoney = data.money;
    }
    UniStorage.saveModuleData('retail', data);
  },

  isUnlocked(item, state) {
    return (state.maxMoney || state.money) >= item.unlockAt;
  }
};
