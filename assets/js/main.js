const iconSpritePath = new URL('../images/ui-icons.svg', document.currentScript.src).href;

// Định dạng tiền tệ VND chuẩn không số lẻ thập phân
function formatVND(amount) {
  return new Intl.NumberFormat('vi-VN', { 
    style: 'currency', 
    currency: 'VND',
    maximumFractionDigits: 0 
  }).format(amount);
}

// 1. TÍNH NĂNG CHUYỂN ĐỔI GIAO DIỆN SÁNG / TỐI (DARK MODE)
function initThemeToggle() {
  const toggleBtn = document.getElementById('themeToggleBtn');
  const savedTheme = localStorage.getItem('unifin_theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);

  const updateButtonLabel = (theme) => {
    if (toggleBtn) {
      const isDark = theme === 'dark';
      const label = isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';
      toggleBtn.querySelector('use').setAttribute('href', iconSpritePath + (isDark ? '#sun' : '#moon'));
      toggleBtn.title = label;
      toggleBtn.setAttribute('aria-label', label);
    }
  };

  updateButtonLabel(savedTheme);

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const nextTheme = isDark ? 'light' : 'dark';
      
      document.documentElement.setAttribute('data-theme', nextTheme);
      localStorage.setItem('unifin_theme', nextTheme);
      updateButtonLabel(nextTheme);

      // Bắn sự kiện CustomEvent để Chart.js ở trang calculator tự cập nhật màu
      window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme: nextTheme } }));
    });
  }
}

function initSiteNavigation() {
  const button = document.getElementById('siteMenuToggle');
  const navigation = document.getElementById('siteNavigation');
  if (!button || !navigation) return;

  function setOpen(isOpen) {
    navigation.classList.toggle('is-open', isOpen);
    button.setAttribute('aria-expanded', String(isOpen));
    button.setAttribute('aria-label', isOpen ? 'Đóng menu' : 'Mở menu');
  }

  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  button.closest('header').addEventListener('keydown', event => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      button.focus();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initSiteNavigation();
  initThemeToggle();
});
