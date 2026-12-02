// UNIFIN team: native horizontal scrolling, no external library.
(() => {
  const track = document.getElementById('teamTrack');
  if (!track) return;
  const cards = [...track.querySelectorAll('.team-card')];
  const prev = document.getElementById('teamPrev');
  const next = document.getElementById('teamNext');
  const navigation = document.getElementById('teamNavigation');
  const status = document.getElementById('teamStatus');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let frame = 0;
  const dots = cards.map((card, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'team-dot';
    button.setAttribute('aria-label', 'Xem ' + card.querySelector('strong').textContent);
    button.addEventListener('click', () => go(index));
    navigation.appendChild(button);
    return button;
  });
  function select(index) {
    current = index;
    cards.forEach((card, i) => card.classList.toggle('is-selected', i === current));
    dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)));
    prev.disabled = current === 0;
    next.disabled = current === cards.length - 1;
    status.textContent = `${current + 1} / ${cards.length}: ${cards[current].querySelector('strong').textContent}`;
  }
  function go(index, immediate = false) {
    index = Math.max(0, Math.min(cards.length - 1, index));
    const card = cards[index];
    const left = card.offsetLeft - track.offsetLeft - (track.clientWidth - card.offsetWidth) / 2;
    track.scrollTo({left, behavior: immediate || reduced.matches ? 'instant' : 'smooth'});
    select(index);
  }
  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  track.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    go(event.key === 'Home' ? 0 : event.key === 'End' ? cards.length - 1 : current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const bounds = track.getBoundingClientRect();
      const center = bounds.left + bounds.width / 2;
      const distance = card => Math.abs(card.getBoundingClientRect().left + card.getBoundingClientRect().width / 2 - center);
      const closest = cards.reduce((best, card, index) => distance(card) < distance(cards[best]) ? index : best, 0);
      if (closest !== current) select(closest);
    });
  }, {passive:true});
  requestAnimationFrame(() => go(matchMedia('(min-width: 1000px)').matches ? 1 : 0, true));
  window.addEventListener('resize', () => go(current, true), {passive:true});
})();
