// UNIFIN: scroll-triggered animation + smooth scroll.
// Khong can thu vien ngoai; noi dung van hien thi neu JS khong chay.
(() => {
  'use strict';
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const main = document.querySelector('main');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = window.matchMedia('(max-width: 767px)');

  // Do chieu cao thanh dieu huong sticky de anchor khong bi che.
  function updateOffset() {
    if (!header) return;
    const toggle = header.querySelector('#siteMenuToggle');
    const expanded = toggle?.getAttribute('aria-expanded') === 'true';
    const mobile = toggle && getComputedStyle(toggle).display !== 'none';
    const height = mobile && expanded ? 65 : Math.ceil(header.getBoundingClientRect().height);
    root.style.setProperty('--unifin-header-offset', `${height}px`);
  }
  updateOffset();
  window.addEventListener('resize', updateOffset, { passive: true });
  if (header && 'ResizeObserver' in window) new ResizeObserver(updateOffset).observe(header);

  // Dong menu mobile khi bam lien ket anchor ngay trong trang.
  header?.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname ||
        url.search !== location.search || !url.hash) return;
    const toggle = header.querySelector('#siteMenuToggle');
    if (toggle?.getAttribute('aria-expanded') === 'true') toggle.click();
    link.closest('details')?.removeAttribute('open');
    updateOffset();
  });

  // Cac khoi doc lap, tranh animate cha va con cung luc.
  // Co the them data-scroll-reveal vao khoi moi trong HTML.
  const selector = [
    '[data-scroll-reveal]',
    '.home-banner-copy', '.feature-grid > img', '.feature-grid > div',
    '.home-help > .container', '.blog-section-top',
    '.blog-story-card',
    '.about-intro > div', '.about-hero-stage', '.about-story h2', '.about-story-photo',
    '.about-story-columns > div', '.about-team-details', '.about-reasons h2',
    '.about-reason', '.about-reasons .btn',
    '.editorial-banner', '.editorial-tools', '.blog-cta-box',
    '.blog-reading-category', '.blog-reading-title', '.blog-reading-intro',
    '.blog-reading-figure', '.blog-reading-section', '.blog-reading-note', '.blog-aside-inner',
    '.calculator-heading', '.loan-controls', '.loan-overview', '.loan-details > h2', '.loan-panel',
    '.student-plans-intro > .container', '.student-plan-card', '.studio-heading', '.studio-card', '.goal-summary',
    '.help-intro-grid > div', '.help-intro-grid > img', '#faq > h2', '.faq-row', '.help-aside',
    'main > .container > .text-center', '.unifin-activity-card', '#financeQuiz', '#sevenDayChallenge',
    'main > .container > .alert', 'main > .container > .row .card:not(.unifin-activity-card)',
    '.site-footer-grid > div', '.site-footer-bottom'
  ].join(',');

  const seen = new WeakSet();
  const registered = new WeakSet();
  const running = new Map();
  const supportsMotion = 'IntersectionObserver' in window && typeof Element.prototype.animate === 'function';
  let observer;

  function cancelMotion() {
    running.forEach(animation => animation.cancel());
    running.clear();
  }
  reduced.addEventListener?.('change', () => { if (reduced.matches) cancelMotion(); });
  // Khong che noi dung khi nguoi dung tab den nut, input hay lien ket.
  document.addEventListener('focusin', event => {
    for (const [target, animation] of running) {
      if (target.contains(event.target)) { animation.cancel(); running.delete(target); }
    }
  });

  if (supportsMotion) {
    observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting);
      visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top ||
        a.boundingClientRect.left - b.boundingClientRect.left);
      visible.forEach(({ target }, index) => {
        observer.unobserve(target);
        if (seen.has(target)) return;
        seen.add(target);
        if (reduced.matches || target.contains(document.activeElement)) return;
        const distance = compact.matches ? 14 : 24;
        const animation = target.animate([
          { opacity: 0.22, translate: `0 ${distance}px` },
          { opacity: 1, translate: '0 0' }
        ], {
          duration: compact.matches ? 420 : 570,
          delay: Math.min(index, 3) * (compact.matches ? 35 : 65),
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards'
        });
        running.set(target, animation);
        const cleanup = () => { if (running.get(target) === animation) running.delete(target); };
        animation.finished.then(cleanup, cleanup);
      });
    }, { threshold: 0, rootMargin: '0px 0px -28px 0px' });
  }

  function scan(scope) {
    if (!observer || !scope) return;
    const elements = [...scope.querySelectorAll(selector)];
    if (scope.matches?.(selector)) elements.unshift(scope);
    elements.forEach(target => {
      if (registered.has(target)) return;
      // Khong lam trung animation neu mot khoi cha da duoc theo doi.
      if (target.parentElement?.closest(selector)) return;
      registered.add(target);
      observer.observe(target);
    });
  }
  scan(main);
  scan(document.querySelector('.site-footer'));

  // Lien ket truc tiep den muc luc bai viet duoc tao sau khi fetch JSON.
  const initialHash = location.hash;
  function findAnchor(hash) {
    if (!hash || hash === '#') return null;
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
    catch { return null; }
  }
  let pendingAnchor = Boolean(initialHash && !findAnchor(initialHash));
  if (main && 'MutationObserver' in window) {
    new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) if (node.nodeType === 1) scan(node);
      }
      if (pendingAnchor && location.hash === initialHash) {
        const target = findAnchor(initialHash);
        if (target) {
          pendingAnchor = false;
          requestAnimationFrame(() => target.scrollIntoView({ block: 'start', behavior: 'auto' }));
        }
      } else if (location.hash !== initialHash) pendingAnchor = false;
    }).observe(main, { childList: true, subtree: true });
  }
})();

// Nút cuộn về đầu trang cho các trang đã nạp motion.js.
(() => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'unifin-back-top';
  button.setAttribute('aria-label', 'Về đầu trang');
  button.innerHTML = `
    <svg viewBox="0 0 384 512" aria-hidden="true">
      <path d="M214.6 41.4c-12.5-12.5-32.8-12.5-45.3 0l-160 160c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L160 141.2V448c0 17.7 14.3 32 32 32s32-14.3 32-32V141.2L329.4 246.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-160-160z"></path>
    </svg>
    <span aria-hidden="true">Về đầu trang</span>
  `;

  function updateVisibility() {
    button.hidden = window.scrollY <= 360 && document.activeElement !== button;
  }
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') button.classList.add('is-hovered');
  });
  button.addEventListener('pointerleave', () => button.classList.remove('is-hovered'));
  button.addEventListener('blur', updateVisibility);
  button.addEventListener('click', () => {
    document.querySelector('.site-header .site-brand')?.focus({ preventScroll: true });
    // Mặc định dùng scroll-behavior trong motion.css, có hỗ trợ Reduce Motion.
    window.scrollTo({ top: 0 });
  });
  window.addEventListener('scroll', updateVisibility, { passive: true });
  updateVisibility();
  document.body.appendChild(button);
})();
