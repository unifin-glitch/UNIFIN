// UNIFIN Insights: minh hoa cach dung fetch, JSON, DOM va Event.
// Các trang dùng chung kho bài viết cục bộ.
document.addEventListener('DOMContentLoaded', function () {
  const grid = document.getElementById('articlesGrid');
  const detail = document.getElementById('articleDetail');
  const home = document.getElementById('homeArticles');
  const about = document.getElementById('aboutNews');
  if (!grid && !detail && !home && !about) return;

  const root = home ? '' : '../';
  const articlePage = home ? 'pages/article-detail.html' : 'article-detail.html';
  const searchKey = value => value.toLocaleLowerCase('vi').normalize('NFD')
    .replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').trim();

  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined && content !== null) node.textContent = content;
    return node;
  }
  function urlFor(article) {
    return articlePage + '?id=' + encodeURIComponent(article.id);
  }
  function imageFor(article) {
    return root + article.image;
  }
  function createCard(article) {
    const card = element('article', 'blog-story-card');
    card.dataset.category = article.category;
    const imageLink = element('a', 'blog-story-image-link');
    imageLink.href = urlFor(article);
    imageLink.setAttribute('aria-label', 'Đọc bài: ' + article.title);
    imageLink.tabIndex = -1;
    const img = element('img', 'blog-story-image');
    img.src = imageFor(article);
    img.alt = article.imageAlt || ('Hình minh họa: ' + article.title);
    img.loading = 'lazy';
    img.decoding = 'async';
    imageLink.appendChild(img);
    card.appendChild(imageLink);

    const body = element('div', 'blog-story-body');
    const category = element('span', 'blog-story-category', article.category);
    body.appendChild(category);
    const h = element('h3', 'blog-story-title');
    const a = element('a', '', article.title);
    a.href = urlFor(article);
    h.appendChild(a);
    body.appendChild(h);
    body.appendChild(element('p', 'blog-story-summary', article.summary));
    const meta = element('div', 'blog-card-meta');
    meta.appendChild(element('span', 'blog-story-time', (article.readMinutes || 4) + ' phút đọc'));
    const read = element('a', 'blog-read-more', 'Đọc bài viết →');
    read.href = urlFor(article);
    read.setAttribute('aria-label', 'Đọc bài: ' + article.title);
    meta.appendChild(read);
    body.appendChild(meta);
    card.appendChild(body);
    const column = element('div', 'col-md-6 col-lg-4 mb-4');
    column.appendChild(card);
    return column;
  }

  function renderList(articles) {
    const search = document.getElementById('articleSearch');
    const pills = document.getElementById('blogCategoryPills');
    const count = document.getElementById('blogResultCount');
    const heading = document.getElementById('latestHeading');
    const ordered = [...articles].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    const pagination = document.getElementById('articlePagination');
    const pageSize = 6;
    const parameters = new URLSearchParams(location.search);
    let category = parameters.get('category') || 'all';
    if (!articles.some(article => article.category === category)) category = 'all';
    search.value = parameters.get('q') || '';
    let page = Math.max(1, Math.floor(Number(parameters.get('page')) || 1));

    function updateUrl() {
      const url = new URL(location.href);
      if (page > 1) url.searchParams.set('page', String(page)); else url.searchParams.delete('page');
      if (category !== 'all') url.searchParams.set('category', category); else url.searchParams.delete('category');
      if (search.value.trim()) url.searchParams.set('q', search.value.trim()); else url.searchParams.delete('q');
      history.replaceState(null, '', url);
    }

    function syncCategory() {
      for (const pill of pills.querySelectorAll('button')) {
        const active = pill.dataset.category === category;
        pill.classList.toggle('is-active', active);
        pill.setAttribute('aria-pressed', String(active));
      }
    }

    function goToPage(next) {
      page = next;
      paint();
      heading.scrollIntoView({block: 'start'});
      heading.focus({preventScroll: true});
    }

    function paintPagination(totalPages) {
      pagination.replaceChildren();
      pagination.hidden = totalPages <= 1;
      if (totalPages <= 1) return;
      function addButton(label, next, disabled, ariaLabel, current = false) {
        const button = element('button', 'blog-page-button', label);
        button.type = 'button';
        button.disabled = disabled;
        button.setAttribute('aria-label', ariaLabel);
        if (current) button.setAttribute('aria-current', 'page');
        button.addEventListener('click', () => goToPage(next));
        pagination.appendChild(button);
      }
      addButton('‹', page - 1, page === 1, 'Trang trước');
      for (let n = 1; n <= totalPages; n++) addButton(String(n), n, false, 'Trang ' + n, n === page);
      addButton('›', page + 1, page === totalPages, 'Trang tiếp theo');
    }

    for (const label of new Set(articles.map(article => article.category))) {
      const button = element('button', 'blog-category-pill', label);
      button.type = 'button';
      button.dataset.category = label;
      button.setAttribute('aria-pressed', 'false');
      pills.appendChild(button);
    }

    function paint() {
      const query = searchKey(search.value || '');
      const filtered = ordered.filter(article =>
        (category === 'all' || article.category === category) &&
        searchKey([article.title, article.summary, article.category, ...(article.takeaways || [])].join(' ')).includes(query)
      );
      heading.textContent = category === 'all' ? 'Bài viết' : category;
      grid.replaceChildren();
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      page = Math.min(page, totalPages);
      const start = (page - 1) * pageSize;
      count.textContent = filtered.length ? `${start + 1}–${Math.min(start + pageSize, filtered.length)} / ${filtered.length} bài viết` : '0 bài viết';
      paintPagination(totalPages);
      updateUrl();
      if (!filtered.length) {
        const empty = element('div', 'col-12');
        empty.appendChild(element('p', 'blog-state', 'Không tìm thấy bài viết phù hợp. Hãy thử từ khóa hoặc chủ đề khác.'));
        grid.appendChild(empty);
        return;
      }
      filtered.slice(start, start + pageSize).forEach(article => grid.appendChild(createCard(article)));
    }

    pills.addEventListener('click', event => {
      const button = event.target.closest('button[data-category]');
      if (!button) return;
      category = button.dataset.category;
      page = 1;
      syncCategory();
      paint();
    });
    const needs = document.getElementById('articleNeeds');
    if (needs) needs.addEventListener('click', event => {
      const choice = event.target.closest('a[data-need-category]');
      if (!choice) return;
      const label = choice.dataset.needCategory;
      if (!articles.some(article => article.category === label)) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      category = label;
      search.value = '';
      page = 1;
      syncCategory();
      paint();
      heading.scrollIntoView({block: 'start'});
      heading.focus({preventScroll: true});
    });
    search.addEventListener('input', () => { page = 1; paint(); });
    syncCategory();
    paint();
  }

  // Rich editorial blocks, with semantic tables and text equivalents for diagrams.
  function renderTable(spec) {
    const wrap = element('div', 'editorial-table-block');
    const scroll = element('div', 'editorial-table-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', spec.caption || 'Bảng minh họa');
    const table = element('table', 'editorial-table');
    table.appendChild(element('caption', '', spec.caption));
    const head = element('thead');
    const headerRow = element('tr');
    spec.headers.forEach(label => {
      const cell = element('th', '', label);
      cell.scope = 'col';
      headerRow.appendChild(cell);
    });
    head.appendChild(headerRow);
    table.appendChild(head);
    const body = element('tbody');
    spec.rows.forEach(row => {
      const tr = element('tr');
      row.forEach((value, index) => {
        const cell = element(index === 0 ? 'th' : 'td', '', String(value));
        if (index === 0) cell.scope = 'row';
        tr.appendChild(cell);
      });
      body.appendChild(tr);
    });
    table.appendChild(body);
    scroll.appendChild(table);
    wrap.appendChild(scroll);
    if (spec.note) wrap.appendChild(element('p', 'editorial-small-note', spec.note));
    return wrap;
  }

  function renderVisual(spec) {
    const figure = element('figure', 'editorial-visual');
    figure.appendChild(element('figcaption', 'editorial-visual-title', spec.title));
    const max = spec.unit === '%' ? 100 : Math.max(1, ...spec.items.map(item => Number(item.value)));
    spec.items.forEach(item => {
      const row = element('div', 'editorial-visual-row');
      const label = element('div', 'editorial-visual-label');
      label.appendChild(element('span', '', item.label));
      label.appendChild(element('strong', '', item.display));
      row.appendChild(label);
      const track = element('div', 'editorial-bar-track');
      track.setAttribute('aria-hidden', 'true');
      const fill = element('div', 'editorial-bar-fill');
      fill.style.width = Math.max(0, Number(item.value) / max * 100) + '%';
      track.appendChild(fill);
      row.appendChild(track);
      figure.appendChild(row);
    });
    if (spec.note) figure.appendChild(element('p', 'editorial-small-note', spec.note));
    return figure;
  }

  function readingProgress(detailNode) {
    const bar = document.getElementById('articleReadingProgress');
    if (!bar) return;
    const update = () => {
      const rect = detailNode.getBoundingClientRect();
      const offset = parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue('--unifin-header-offset')) || 75;
      const distance = Math.max(1, rect.height - window.innerHeight + offset);
      const ratio = Math.min(1, Math.max(0, (offset - rect.top) / distance));
      bar.style.transform = `scaleX(${ratio})`;
    };
    let pending = false;
    function schedule() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; update(); });
    }
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(detailNode);
    update();
  }

  function renderDetail(articles) {
    const id = new URLSearchParams(location.search).get('id');
    const article = articles.find(a => a.id === id);
    detail.replaceChildren();
    const toc = document.getElementById('articleToc');
    toc.replaceChildren();
    const related = document.getElementById('relatedArticles');
    if (!article) {
      detail.appendChild(element('h1', 'blog-reading-title', 'Không tìm thấy bài viết'));
      detail.appendChild(element('p', 'blog-reading-intro', 'Bài viết không tồn tại hoặc đường dẫn chưa đúng. Bạn có thể quay lại trang Tin tức & bài viết.'));
      document.getElementById('articleCrumbCurrent').textContent = 'Bài viết';
      toc.closest('aside').hidden = true;
      related.closest('section').hidden = true;
      const back = element('a', 'blog-back-link', 'Quay lại danh sách bài viết');
      back.href = 'articles.html';
      detail.appendChild(back);
      return;
    }
    document.title = article.title + ' | UniFin Insights';
    document.getElementById('articleCrumbCurrent').textContent = article.category;
    detail.appendChild(element('div', 'blog-reading-category', article.category + ' · ' + (article.readMinutes || 4) + ' phút đọc'));
    detail.appendChild(element('h1', 'blog-reading-title', article.title));
    const byline = element('div', 'editorial-byline');
    byline.appendChild(element('span', '', article.author || 'Ban biên tập UNIFIN'));
    if (article.reviewed) {
      const date = element('time', '', 'Biên soạn lại: ' + article.reviewed.split('-').reverse().join('/'));
      date.dateTime = article.reviewed;
      byline.appendChild(date);
    }
    detail.appendChild(byline);
    const figure = element('figure', 'blog-reading-figure');
    const picture = element('img', 'blog-reading-cover');
    picture.src = imageFor(article);
    picture.alt = article.imageAlt || ('Minh họa cho bài viết ' + article.title);
    picture.decoding = 'async';
    figure.appendChild(picture);
    const caption = element('figcaption', 'blog-reading-caption', article.illustration || 'Ảnh minh họa');
    if (article.photoSource) {
      caption.append(' · ');
      const source = element('a', '', 'Pexels');
      source.href = article.photoSource;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      caption.appendChild(source);
    }
    figure.appendChild(caption);
    detail.appendChild(figure);
    detail.appendChild(element('p', 'blog-reading-intro', article.intro));

    if (article.takeaways?.length) {
      const summary = element('section', 'editorial-keypoints');
      summary.appendChild(element('h2', '', 'Điểm chính cần nhớ'));
      const ul = element('ul');
      article.takeaways.forEach(point => ul.appendChild(element('li', '', point)));
      summary.appendChild(ul);
      detail.appendChild(summary);
    }

    const inlineToc = element('details', 'editorial-inline-toc');
    inlineToc.open = true;
    inlineToc.appendChild(element('summary', '', 'Nội dung bài viết'));
    const inlineList = element('ol');
    inlineToc.appendChild(inlineList);
    detail.appendChild(inlineToc);

    function addToc(label, id) {
      const tocLink = element('a', '', label);
      tocLink.href = '#' + id;
      toc.appendChild(tocLink);
      const li = element('li');
      const link = element('a', '', label);
      link.href = '#' + id;
      li.appendChild(link);
      inlineList.appendChild(li);
    }

    article.sections.forEach((section, idx) => {
      const sectionId = 'muc-' + (idx + 1);
      const sectionElement = element('section', 'blog-reading-section');
      sectionElement.id = sectionId;
      sectionElement.appendChild(element('h2', '', /^(Bước|Mục)\s+\d/i.test(section.heading)
        ? section.heading : `${idx + 1}. ${section.heading}`));
      (section.paragraphs || []).forEach(p => sectionElement.appendChild(element('p', '', p)));
      if (Array.isArray(section.bullets) && section.bullets.length) {
        const ul = element('ul', 'blog-reading-bullets');
        section.bullets.forEach(item => ul.appendChild(element('li', '', item)));
        sectionElement.appendChild(ul);
      }
      if (section.table) sectionElement.appendChild(renderTable(section.table));
      if (section.visual) sectionElement.appendChild(renderVisual(section.visual));
      if (section.callout) {
        const note = element('div', 'editorial-callout');
        note.appendChild(element('strong', '', 'Lưu ý'));
        note.appendChild(element('p', '', section.callout));
        sectionElement.appendChild(note);
      }
      detail.appendChild(sectionElement);
      addToc(section.heading, sectionId);
    });

    if (article.faq?.length) {
      const faq = element('section', 'blog-reading-section editorial-faq');
      faq.id = 'cau-hoi-thuong-gap';
      faq.appendChild(element('h2', '', 'Câu hỏi thường gặp'));
      article.faq.forEach(item => {
        const disclosure = element('details', 'editorial-faq-row');
        disclosure.appendChild(element('summary', '', item.question));
        disclosure.appendChild(element('p', '', item.answer));
        faq.appendChild(disclosure);
      });
      detail.appendChild(faq);
      addToc('Câu hỏi thường gặp', faq.id);
    }
    if (article.cta) {
      const action = element('div', 'blog-article-action');
      action.appendChild(element('h2', '', 'Thực hành ngay trên UNIFIN'));
      action.appendChild(element('p', '', 'Thử áp dụng ví dụ bằng số liệu của bạn hoặc dữ liệu giả định. Công cụ chỉ hỗ trợ học tập và mô phỏng.'));
      const link = element('a', 'btn btn-unifin', article.cta.label + ' →');
      link.href = article.cta.href;
      action.appendChild(link);
      detail.appendChild(action);
    }
    if (article.sources?.length) {
      const references = element('section', 'blog-reading-section blog-references');
      references.id = 'nguon-tham-khao';
      references.appendChild(element('h2', '', 'Nguồn tham khảo'));
      references.appendChild(element('p', '', 'UNIFIN biên soạn độc lập, với ví dụ minh họa bằng VNĐ. Nguồn quốc tế được dùng để giải thích nguyên tắc chung, không áp dụng quy định nước ngoài cho Việt Nam.'));
      const list = element('ul', 'blog-reading-bullets');
      article.sources.forEach(reference => {
        const li = element('li');
        const link = element('a', '', reference.label + ' ↗');
        link.href = reference.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        li.appendChild(link);
        list.appendChild(li);
      });
      references.appendChild(list);
      detail.appendChild(references);
      addToc('Nguồn tham khảo', references.id);
    }
    const notice = element('div', 'blog-reading-note');
    notice.appendChild(element('strong', '', 'Lưu ý về nội dung'));
    notice.appendChild(element('p', '', 'Bài viết được biên soạn cho mục đích học tập và sử dụng dữ liệu ví dụ. Không thay thế tư vấn tài chính, pháp lý hoặc điều khoản sản phẩm thực tế.'));
    detail.appendChild(notice);
    const nav = element('nav', 'editorial-next-prev');
    nav.setAttribute('aria-label', 'Bài viết trước và tiếp theo');
    const index = articles.indexOf(article);
    const previous = articles[index - 1], next = articles[index + 1];
    for (const [candidate, label] of [[previous, '← Bài trước'], [next, 'Bài tiếp theo →']]) {
      if (!candidate) continue;
      const link = element('a', 'editorial-neighbor');
      link.href = urlFor(candidate);
      link.appendChild(element('span', '', label));
      link.appendChild(element('strong', '', candidate.title));
      nav.appendChild(link);
    }
    detail.appendChild(nav);

    const suggestions = articles.filter(a => a.id !== article.id).sort((a,b) => Number(b.category === article.category) - Number(a.category === article.category)).slice(0,6);
    suggestions.forEach(item => related.appendChild(createCard(item)));
    const contextLink = document.getElementById('articleContextLink');
    if (contextLink && article.cta) {
      contextLink.textContent = article.cta.label + ' →';
      contextLink.href = article.cta.href;
    }
    window.UnifinArticleSearch.highlightArticle(detail);
    readingProgress(detail);
  }

  const pendingLabels = [grid, detail, about, home]
    .map(section => section?.querySelector('.blog-state'))
    .filter(Boolean);
  pendingLabels.forEach(label => label.classList.add('unifin-loading'));

  window.UnifinArticleSearch.loadArticles()
    .then(articles => {
      if (grid) renderList(articles);
      if (detail) renderDetail(articles);
      if (about) {
        const news = articles.filter(article => article.category === 'Tin dự án').slice(0, 3);
        about.replaceChildren(...news.map(createCard));
        if (!news.length) about.appendChild(element('p', 'col-12 blog-state', 'Chưa có tin dự án.'));
      }
      if (home) {
        home.replaceChildren();
        const featured = articles.filter(article => article.homeFeatured).slice(0, 3);
        const selection = featured.length ? featured : articles.slice(0, 3);
        selection.forEach(article => home.appendChild(createCard(article)));
      }
    })
    .catch(error => {
      if (about) about.textContent = 'Không tải được tin dự án. Hãy mở trang Tin tức & bài viết để thử lại.';
      if (home) home.textContent = 'Không tải được bài viết. Hãy chạy dự án bằng Live Server.';
      if (grid) grid.textContent = 'Không tải được bài viết. Hãy chạy dự án bằng Live Server. (' + error.message + ')';
      if (detail) detail.textContent = 'Không tải được bài viết. Hãy chạy dự án bằng Live Server. (' + error.message + ')';
    })
    .finally(() => pendingLabels.forEach(label => label.classList.remove('unifin-loading')));
});
