// Native disclosure controls also work with a keyboard and on touch screens.
(() => {
  const header = document.querySelector('.site-header');
  const groups = [...header.querySelectorAll('.nav-group')];
  function closeGroups(except) {
    groups.forEach(group => { if (group !== except) group.open = false; });
  }
  groups.forEach(group => {
    const summary = group.querySelector('summary');
    let openedByHover = false;
    summary.addEventListener('click', event => {
      if (openedByHover && group.open && event.detail > 0) event.preventDefault();
      openedByHover = false;
    });
    summary.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && matchMedia('(min-width: 1024px)').matches) {
        openedByHover = !group.open;
        closeGroups(group);
        group.open = true;
      }
    });
    group.addEventListener('keydown', event => {
      if (event.key === 'Escape' && group.open) {
        event.stopPropagation();
        group.open = false;
        group.querySelector('summary').focus();
      }
    });
  });
  header.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && matchMedia('(min-width: 1024px)').matches &&
        !groups.some(group => group.open && group.contains(document.activeElement))) closeGroups();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('.mega-panel a');
    if (link) {
      closeGroups();
      const menu = document.getElementById('siteNavigation');
      const button = document.getElementById('siteMenuToggle');
      if (menu && button && menu.classList.contains('is-open')) {
        menu.classList.remove('is-open');
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-label', 'Mở menu');
      }
      return;
    }
    closeGroups(event.target.closest('.nav-group'));
  });
  document.addEventListener('focusin', event => closeGroups(event.target.closest('.nav-group')));
  header.querySelectorAll('.site-nav > a, .site-nav-actions').forEach(item => {
    item.addEventListener('pointerenter', () => closeGroups());
  });

})();
