(function ($) {
  const catalog = $('#productCatalog');
  const featured = $('#featuredProducts');
  const detail = $('#productDetail');
  const isHome = featured.length > 0;
  const pagePrefix = isHome ? 'pages/' : '';
  const assetPrefix = isHome ? '' : '../';
  const termText = months => months ? months + ' tháng' : 'Linh hoạt';
  const money = amount => formatVND(amount);
  const normalize = value => value.toLocaleLowerCase('vi').normalize('NFD')
    .replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').trim();

  function productCard(product) {
    const url = pagePrefix + 'product-detail.html?id=' + encodeURIComponent(product.id);
    const card = $('<article>', { class: 'student-plan-card card', 'data-scroll-reveal': '' });
    const image = $('<img>', { src: assetPrefix + product.image, alt: '', loading: 'lazy' });
    const body = $('<div>');
    body.append(
      $('<p>', { class: 'eyebrow', text: product.categoryLabel }),
      $('<h3>', { class: 'h5', text: product.name }),
      $('<p>', { text: product.summary }),
      $('<p>', { text: termText(product.months) + ' · Phí ' + money(product.fee) }),
      $('<a>', { href: url, class: 'font-weight-bold mt-auto', text: 'Xem chi tiết',
        'aria-label': 'Xem chi tiết ' + product.name })
    );
    return card.append(image, body);
  }

  function showCatalog(products) {
    const categories = new Map(products.map(product => [product.category, product.categoryLabel]));
    const category = $('#productCategory');
    for (const [value, label] of categories) category.append($('<option>', { value, text: label }));

    function updateCatalog() {
      const keyword = normalize($('#productSearch').val());
      const selectedCategory = category.val();
      const selectedTerm = $('#productTerm').val();
      const order = $('#productOrder').val();
      const results = products.filter(product => {
        const term = product.months === 0 ? 'flexible' : product.months <= 6 ? 'short' : 'long';
        return (!selectedCategory || product.category === selectedCategory) &&
          (!selectedTerm || term === selectedTerm) &&
          normalize(product.name + ' ' + product.summary + ' ' + product.categoryLabel).includes(keyword);
      });
      if (order === 'fee') results.sort((a, b) => a.fee - b.fee);
      if (order === 'name') results.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      catalog.empty().append(results.map(productCard));
      $('#catalogStatus').text(results.length ? results.length + ' sản phẩm mô phỏng' : 'Không có sản phẩm phù hợp.');
    }

    $('#productSearch').on('input', updateCatalog);
    $('#productFilters select').on('change', updateCatalog);
    updateCatalog();
  }

  function showDetail(products) {
    const id = new URLSearchParams(location.search).get('id');
    const product = products.find(item => item.id === id);
    if (!product) {
      $('#productSummary').text('Không tìm thấy sản phẩm. Quay lại danh mục để chọn một ví dụ.');
      return;
    }

    $('#productName, #consultProductName').text(product.name);
    $('#productSummary').text(product.summary);
    $('#productType').text(product.categoryLabel);
    $('#productCover').attr('src', assetPrefix + product.image);
    $('#productScenario').text(product.scenario);
    $('#productBenefit').text(product.benefit);
    $('#productConditions').text(product.conditions);
    $('#productMonths').text(termText(product.months));
    $('#productFee').text(money(product.fee));
    $('#productToolLink').attr('href', {
      'tiet-kiem': product.id === 'hoc-phi' ? 'tuition.html' : 'planner.html',
      vay: 'calculator.html',
      'thanh-toan': 'products.html#ngan-sach'
    }[product.category]);
    $('#productConsultLink').attr('href', 'contact.html?topic=product&product=' + encodeURIComponent(product.name));

    const faq = $('#productFaq');
    product.faq.forEach(({ question, answer }, index) => {
      const answerId = 'product-answer-' + index;
      const button = $('<button>', {
        type: 'button', class: 'btn btn-outline-unifin btn-block text-left justify-content-start mb-2',
        'aria-expanded': 'false', 'aria-controls': answerId, text: question
      });
      const paragraph = $('<p>', { id: answerId, text: answer, hidden: true });
      faq.append($('<div>', { class: 'mb-3' }).append(button, paragraph));
    });
    faq.on('click', '[aria-controls]', function () {
      const button = $(this);
      const open = button.attr('aria-expanded') === 'false';
      faq.find('[aria-controls]').attr('aria-expanded', 'false');
      faq.find('p').prop('hidden', true);
      if (open) {
        button.attr('aria-expanded', 'true');
        $('#' + button.attr('aria-controls')).prop('hidden', false);
      }
    });
    initProductSimulation(product);
    detail.prop('hidden', false);
  }

  if (!catalog.length && !isHome && !detail.length) return;
  const errorMessage = 'Chưa tải được dữ liệu sản phẩm. Hãy thử tải lại trang.';
  const loadingLabels = $('#catalogStatus, #featuredProductsStatus, #productSummary');
  loadingLabels.addClass('unifin-loading');
  $.ajax({ url: assetPrefix + 'assets/data/products.json', dataType: 'json' })
    .done(products => {
      if (!Array.isArray(products)) {
        $('#catalogStatus, #featuredProductsStatus, #productSummary').text(errorMessage);
        return;
      }
      if (catalog.length) showCatalog(products);
      if (detail.length) showDetail(products);
      if (isHome) {
        const items = products.filter(product => product.featured).slice(0, 3);
        featured.append(items.map(productCard));
        $('#featuredProductsStatus').prop('hidden', items.length > 0).text(items.length ? '' : 'Chưa có sản phẩm nổi bật.');
      }
    })
    .fail(() => loadingLabels.text(errorMessage))
    .always(() => loadingLabels.removeClass('unifin-loading'));
})(window.jQuery);
