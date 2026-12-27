// index.js
document.addEventListener('DOMContentLoaded', () => {
  const modal = document.getElementById('settings-modal');
  const btnOpen = document.getElementById('btn-open-settings');
  const btnClose = document.getElementById('btn-close-settings');
  const volumeSlider = document.getElementById('volume-slider');
  const volumeValue = document.getElementById('volume-value');
  const langButtons = document.querySelectorAll('.lang-btn');

  // 初始化畫面狀態
  const settings = UniStorage.getSettings();
  volumeSlider.value = settings.volume;
  volumeValue.textContent = `${settings.volume}%`;
  updateLangButtons(settings.lang);
  applyI18n();

  // 開關設定彈窗
  btnOpen.addEventListener('click', () => {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  });

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  };

  btnClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // 音量調整（即時同步 BGM 與按鍵音效）
  volumeSlider.addEventListener('input', (e) => {
    const vol = Number(e.target.value);
    volumeValue.textContent = `${vol}%`;
    UniStorage.saveSettings({ volume: vol });
    UniAudio.updateVolume(vol);
  });

  // 語言切換
  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selectedLang = btn.getAttribute('data-lang');
      UniStorage.saveSettings({ lang: selectedLang });
      updateLangButtons(selectedLang);
      applyI18n();
    });
  });

  function updateLangButtons(activeLang) {
    langButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-lang') === activeLang);
    });
  }
});
