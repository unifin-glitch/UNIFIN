let allProducts = [];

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
      toggleBtn.innerText = theme === 'dark' ? '☀️ Sáng' : '🌙 Tối';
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

// 2. NẠP DỮ LIỆU SẢN PHẨM TỪ FILE JSON (FETCH API)
async function loadProductsData() {
  const productContainer = document.getElementById('productCardGrid');
  if (!productContainer) return;

  try {
    productContainer.innerHTML = `
      <div class="col-12 text-center py-5">
        <div class="spinner-border text-primary" role="status"></div>
        <p class="mt-2 text-muted">Đang kết nối kho dữ liệu UniFin...</p>
      </div>
    `;

    const isInsidePages = window.location.pathname.includes('/pages/');
    const jsonPath = isInsidePages ? '../assets/data/products.json' : 'assets/data/products.json';

    const response = await fetch(jsonPath);
    if (!response.ok) throw new Error(`Mã lỗi HTTP: ${response.status}`);

    allProducts = await response.json();
    renderProducts(allProducts);
  } catch (error) {
    productContainer.innerHTML = `
      <div class="col-12">
        <div class="alert alert-danger shadow-sm">
          <strong>Lỗi nạp dữ liệu:</strong> ${error.message}. Vui lòng mở trang web thông qua máy chủ cục bộ (Live Server).
        </div>
      </div>
    `;
  }
}

// 3. HIỂN THỊ DANH SÁCH THẺ SẢN PHẨM (CARD GRID)
function renderProducts(products) {
  const container = document.getElementById('productCardGrid');
  if (!container) return;

  if (!products || products.length === 0) {
    container.innerHTML = '<div class="col-12 text-center py-5 text-muted">Không tìm thấy gói giải pháp nào phù hợp.</div>';
    return;
  }

  const isInsidePages = window.location.pathname.includes('/pages/');
  const detailLinkPrefix = isInsidePages ? 'product-detail.html' : 'pages/product-detail.html';
  const savedFavorites = JSON.parse(localStorage.getItem('unifin_favorites') || '[]');

  container.innerHTML = products.map(item => {
    const isFav = savedFavorites.includes(item.id);
    return `
      <div class="col-md-6 col-lg-4 mb-4">
        <div class="card card-product p-3 h-100">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="badge badge-custom">${item.badge}</span>
            <span class="text-muted small font-weight-bold text-uppercase">${item.category}</span>
          </div>
          <h5 class="font-weight-bold mt-2 text-primary">${item.name}</h5>
          <p class="text-muted small flex-grow-1">${item.shortDesc}</p>
          <div class="border-top pt-2 mb-3">
            <div class="d-flex justify-content-between small py-1">
              <span class="text-muted">Lãi suất tham chiếu:</span>
              <strong class="text-danger">${item.interestRate}% / năm</strong>
            </div>
            <div class="d-flex justify-content-between small py-1">
              <span class="text-muted">Kỳ hạn chuẩn:</span>
              <strong>${item.term > 0 ? item.term + ' tháng' : 'Linh hoạt'}</strong>
            </div>
          </div>
          <div class="d-flex justify-content-between align-items-center">
            <a href="${detailLinkPrefix}?id=${item.id}" class="btn btn-sm btn-outline-unifin">Xem chi tiết</a>
            <button class="btn btn-sm ${isFav ? 'btn-danger text-white' : 'btn-light border'} btn-favorite" data-id="${item.id}" title="${isFav ? 'Bỏ lưu' : 'Lưu quan tâm'}">
              ${isFav ? '❤️' : '🤍'}
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  attachFavoriteEvents();
}

// 4. BỘ LỌC VÀ SẮP XẾP DỮ LIỆU ĐỘNG
function filterAndSortProducts() {
  const keyword = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
  const category = document.getElementById('categoryFilter')?.value || 'all';
  const sortBy = document.getElementById('sortBy')?.value || 'default';

  let filtered = allProducts.filter(item => {
    const matchKey = item.name.toLowerCase().includes(keyword) || item.shortDesc.toLowerCase().includes(keyword);
    const matchCat = (category === 'all') || (item.category === category);
    return matchKey && matchCat;
  });

  if (sortBy === 'rate-asc') filtered.sort((a, b) => a.interestRate - b.interestRate);
  if (sortBy === 'rate-desc') filtered.sort((a, b) => b.interestRate - a.interestRate);
  if (sortBy === 'name-asc') filtered.sort((a, b) => a.name.localeCompare(b.name));

  renderProducts(filtered);
}

// 5. TRANG CHI TIẾT SẢN PHẨM (PRODUCT DETAIL)
async function initProductDetailPage() {
  const detailContainer = document.getElementById('productDetailContent');
  if (!detailContainer) return;

  const urlParams = new URLSearchParams(window.location.search);
  const productId = urlParams.get('id');

  if (!productId) {
    detailContainer.innerHTML = '<div class="alert alert-warning my-4">Vui lòng chọn một gói dịch vụ từ danh mục sản phẩm.</div>';
    return;
  }

  try {
    const isInsidePages = window.location.pathname.includes('/pages/');
    const jsonPath = isInsidePages ? '../assets/data/products.json' : 'assets/data/products.json';
    const response = await fetch(jsonPath);
    const products = await response.json();
    const product = products.find(p => p.id === productId);

    if (!product) {
      detailContainer.innerHTML = '<div class="alert alert-danger my-4">Không tìm thấy dữ liệu gói sản phẩm này.</div>';
      return;
    }

    document.getElementById('detailTitle').innerText = product.name;
    document.getElementById('detailBadge').innerText = product.badge;
    document.getElementById('detailDesc').innerText = product.fullDesc;
    document.getElementById('detailRate').innerText = `${product.interestRate}% / năm`;
    document.getElementById('detailMinAmount').innerText = formatVND(product.minAmount);
    document.getElementById('detailEligibility').innerText = product.eligibility;

    const featureList = document.getElementById('detailFeatures');
    if (featureList) {
      featureList.innerHTML = product.features.map(f => `<li class="mb-1">${f}</li>`).join('');
    }
  } catch (err) {
    detailContainer.innerHTML = `<div class="alert alert-danger my-4">Lỗi tải chi tiết: ${err.message}</div>`;
  }
}

// 6. XỬ LÝ LƯU DANH SÁCH QUAN TÂM VÀO LOCALSTORAGE
function attachFavoriteEvents() {
  document.querySelectorAll('.btn-favorite').forEach(btn => {
    btn.addEventListener('click', function () {
      const id = this.getAttribute('data-id');
      let favs = JSON.parse(localStorage.getItem('unifin_favorites') || '[]');

      if (!favs.includes(id)) {
        favs.push(id);
        this.innerHTML = '❤️';
        this.className = 'btn btn-sm btn-danger text-white btn-favorite';
        this.title = 'Bỏ lưu';
      } else {
        favs = favs.filter(i => i !== id);
        this.innerHTML = '🤍';
        this.className = 'btn btn-sm btn-light border btn-favorite';
        this.title = 'Lưu quan tâm';
      }

      localStorage.setItem('unifin_favorites', JSON.stringify(favs));
    });
  });
}

// KHỞI CHẠY CÁC HÀM SỰ KIỆN
document.addEventListener('DOMContentLoaded', function () {
  initThemeToggle();
  loadProductsData();
  initProductDetailPage();

  document.getElementById('searchInput')?.addEventListener('input', filterAndSortProducts);
  document.getElementById('categoryFilter')?.addEventListener('change', filterAndSortProducts);
  document.getElementById('sortBy')?.addEventListener('change', filterAndSortProducts);
});