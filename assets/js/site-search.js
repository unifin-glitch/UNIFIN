(() => {
  const scriptUrl = document.currentScript.src;
  const articlesUrl = new URL('../data/articles.json', scriptUrl);
  const detailUrl = new URL('../../pages/article-detail.html', scriptUrl);
  const normalize = text => text.trim().slice(0, 100).trim().normalize('NFC');
  const fold = text => text.toLocaleLowerCase('vi').normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/đ/g, 'd');
  const searchText = (text, accented) => accented
    ? text.normalize('NFC').toLocaleLowerCase('vi')
    : fold(text);
  const hasAccents = text => fold(text) !== searchText(text, true);

  function findRanges(text, query) {
    const accented = hasAccents(query);
    const needle = searchText(query, accented);
    if (!needle) return [];
    const offsets = [];
    let haystack = '';
    for (const part of text.matchAll(/[^\p{M}]\p{M}*|\p{M}+/gu)) {
      const chunk = searchText(part[0], accented);
      haystack += chunk;
      for (let i = 0; i < chunk.length; i += 1) offsets.push(part);
    }

    const ranges = [];
    for (let start = haystack.indexOf(needle); start !== -1; start = haystack.indexOf(needle, start + needle.length)) {
      const first = offsets[start];
      const last = offsets[start + needle.length - 1];
      ranges.push([first.index, last.index + last[0].length]);
    }
    return ranges;
  }

  function markedText(text, query) {
    const result = document.createDocumentFragment();
    let previous = 0;
    for (const [start, end] of findRanges(text, query)) {
      result.append(text.slice(previous, start));
      const mark = document.createElement('mark');
      mark.className = 'site-search-mark';
      mark.textContent = text.slice(start, end);
      result.append(mark);
      previous = end;
    }
    result.append(text.slice(previous));
    return result;
  }

  let articleRequest;
  function loadArticles() {
    if (!articleRequest) {
      articleRequest = fetch(articlesUrl)
        .then(response => {
          if (!response.ok) throw new Error('Không thể tải kho bài viết');
          return response.json();
        })
        .then(articles => {
          if (!Array.isArray(articles)) throw new Error('Dữ liệu bài viết không đúng định dạng');
          return articles;
        })
        .catch(error => {
          articleRequest = undefined;
          throw error;
        });
    }
    return articleRequest;
  }

  function highlightArticle(article) {
    const query = normalize(new URLSearchParams(location.search).get('q') || '');
    if (!query) return;
    const accented = hasAccents(query);
    const key = searchText(query, accented);
    const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
    const matching = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement.closest('nav, .editorial-inline-toc, mark')) continue;
      if (node.data.trim() && searchText(node.data, accented).includes(key)) {
        matching.push(node);
      }
    }
    matching.forEach(node => node.replaceWith(markedText(node.data, query)));
  }

  window.UnifinArticleSearch = { loadArticles, highlightArticle };

  const triggers = [...document.querySelectorAll('.site-search-trigger')];
  const dialog = document.createElement('dialog');
  if (!triggers.length || typeof dialog.showModal !== 'function') return;
  dialog.id = 'siteSearchDialog';
  dialog.className = 'site-search-dialog';
  dialog.setAttribute('aria-labelledby', 'siteSearchLabel');
  dialog.innerHTML = `
    <div class="site-search-panel">
      <div class="site-search-heading">
        <h2 id="siteSearchLabel">Tìm trong UNIFIN</h2>
        <button class="site-search-close" type="button" aria-label="Đóng tìm kiếm">×</button>
      </div>
      <div class="site-search-field">
        <label for="siteSearchInput" class="sr-only">Nhập từ khóa tìm bài viết</label>
        <input id="siteSearchInput" type="search" placeholder="Nhập từ khóa, ví dụ: học phí" maxlength="100" autocomplete="off" autofocus>
      </div>
      <div class="site-search-suggestions">
        <p>Gợi ý tìm kiếm</p>
        <div class="site-search-keywords"></div>
      </div>
      <p class="site-search-status" role="status"></p>
      <ul class="site-search-results" aria-label="Kết quả tìm kiếm" hidden></ul>
    </div>`;
  document.body.append(dialog);

  const input = dialog.querySelector('input');
  const suggestions = dialog.querySelector('.site-search-suggestions');
  const keywords = dialog.querySelector('.site-search-keywords');
  const status = dialog.querySelector('.site-search-status');
  const results = dialog.querySelector('.site-search-results');
  let index;
  let revision = 0;
  let opener;

  function collectText(value) {
    if (typeof value === 'string') return [value];
    if (!value || typeof value !== 'object') return [];
    return Object.values(value).flatMap(collectText);
  }

  function indexArticles(articles) {
    return articles.map(article => ({
      ...article,
      passages: collectText([
        article.intro, article.category, article.takeaways, article.faq,
        article.sections.map(({ heading, paragraphs, bullets, table, callout, visual }) => [
          heading, paragraphs, bullets, table, callout,
          visual && [visual.title, visual.note, visual.items.map(({ label, display }) => [label, display])]
        ])
      ])
    }));
  }

  function snippet(text, query) {
    if (text.length <= 156) return text;
    const beginning = Math.max(0, (findRanges(text, query)[0]?.[0] || 0) - 36);
    const end = beginning + 156;
    return (beginning ? '…' : '') + text.slice(beginning, end) + (end < text.length ? '…' : '');
  }

  function renderResult({article, passage}, query) {
    const row = document.createElement('li');
    const link = document.createElement('a');
    const url = new URL(detailUrl);
    url.search = new URLSearchParams({id: article.id, q: query});
    link.href = url.href;
    const title = document.createElement('strong');
    title.append(markedText(article.title, query));
    const description = document.createElement('span');
    description.append(markedText(snippet(passage || article.summary || article.title, query), query));
    link.append(title, description);
    row.append(link);
    return row;
  }

  async function refresh() {
    const request = ++revision;
    const query = normalize(input.value);
    suggestions.hidden = Boolean(query);
    results.hidden = true;
    results.replaceChildren();
    status.textContent = '';
    if (!query) return;
    if (!index) status.textContent = 'Đang tải bài viết…';

    try {
      index ||= indexArticles(await loadArticles());
      if (request !== revision) return;
      const accented = hasAccents(query);
      const key = searchText(query, accented);
      const matches = [];
      index.forEach(article => {
        const inTitle = searchText(article.title, accented).includes(key);
        const passage = article.passages.find(text => searchText(text, accented).includes(key));
        if (inTitle || passage) matches.push({article, passage, inTitle});
      });
      matches.sort((a, b) => Number(b.inTitle) - Number(a.inTitle));
      status.textContent = matches.length ? matches.length + ' bài viết phù hợp' : 'Không tìm thấy kết quả.';
      results.append(...matches.map(match => renderResult(match, query)));
      results.hidden = !matches.length;
    } catch {
      if (request === revision) status.textContent = 'Chưa tải được bài viết. Hãy thử nhập lại từ khóa.';
    }
  }

  for (const phrase of ['Học phí', 'Tiết kiệm', 'Chi tiêu', 'Lãi suất', 'An toàn số']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = phrase;
    button.addEventListener('click', () => {
      input.value = phrase;
      input.focus();
      refresh();
    });
    keywords.append(button);
  }

  triggers.forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      opener = button;
      dialog.showModal();
      input.focus();
    });
  });
  input.addEventListener('input', refresh);
  dialog.querySelector('.site-search-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus());
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const links = [...results.querySelectorAll('a')];
    if (!links.length) return;
    const current = links.indexOf(document.activeElement);
    if (current < 0 && document.activeElement !== input) return;
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? current + 1 : current - 1;
    (links[next] || (current < 0 ? links.at(-1) : input)).focus();
  });
})();
