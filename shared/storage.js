// shared/storage.js
const UniStorage = {
  KEYS: {
    SETTINGS: 'unipos_settings',
    PROFILE: 'unipos_profile', // 預留給未來大廳的經驗值與成就系統
    MODULE_PREFIX: 'unipos_module_' // 各店完全獨立：unipos_module_retail 等
  },

  // --- 全域設定（音量、語言） ---
  getSettings() {
    const raw = localStorage.getItem(this.KEYS.SETTINGS);
    return raw ? JSON.parse(raw) : { volume: 80, lang: 'zh-TW' };
  },

  saveSettings(partial) {
    const current = this.getSettings();
    const updated = { ...current, ...partial };
    localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(updated));
    return updated;
  },

  // --- 各店獨立存檔 ---
  getModuleData(moduleId) {
    const raw = localStorage.getItem(this.KEYS.MODULE_PREFIX + moduleId);
    return raw ? JSON.parse(raw) : null;
  },

  saveModuleData(moduleId, data) {
    localStorage.setItem(this.KEYS.MODULE_PREFIX + moduleId, JSON.stringify(data));
  },

  clearModuleData(moduleId) {
    localStorage.removeItem(this.KEYS.MODULE_PREFIX + moduleId);
  },

  // --- 預留：玩家經驗值與成就（未來擴充用） ---
  getProfile() {
    const raw = localStorage.getItem(this.KEYS.PROFILE);
    return raw ? JSON.parse(raw) : { exp: 0, level: 1, achievements: [] };
  }
};
