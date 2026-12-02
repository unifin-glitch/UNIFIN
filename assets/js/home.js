(() => {
  const image = document.querySelector('#homeBannerImage');
  const copy = document.querySelector('#homeBannerCopy');
  const title = document.querySelector('#homeBannerTitle');
  const description = document.querySelector('#homeBannerText');
  const link = document.querySelector('#homeBannerLink');
  const position = document.querySelector('#homeBannerPosition');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const slides = [
    {
      image: image.getAttribute('src'),
      title: [title.firstChild.textContent, title.querySelector('em').textContent],
      text: description.textContent.trim(),
      label: link.textContent.trim(),
      href: link.getAttribute('href')
    },
    {
      image: 'assets/images/editorial/quan-ly-chi-tieu.webp',
      title: ["Chi tiêu rõ ràng.", "Chủ động mỗi tháng."],
      text: 'Cộng tiền nhà, ăn uống và đi lại để biết tháng này còn dư bao nhiêu.',
      label: 'Tính ngân sách tháng',
      href: 'pages/products.html#ngan-sach'
    },
    {
      image: 'assets/images/editorial/tin-tuc-hero.webp',
      title: ["Chuyện tiền bạc.", "Đọc cùng UNIFIN."],
      text: 'Đọc cẩm nang tài chính dành cho sinh viên và cập nhật từ UNIFIN.',
      label: 'Xem tin & bài viết',
      href: 'pages/articles.html'
    }
  ];

  let active = 0;
  let slideAnimation;

  function changeSlide(step) {
    active = (active + step + slides.length) % slides.length;
    const slide = slides[active];
    image.src = slide.image;
    const accent = document.createElement('em');
    accent.textContent = slide.title[1];
    title.replaceChildren(slide.title[0], document.createElement('br'), accent);
    description.textContent = slide.text;
    link.textContent = slide.label;
    link.href = slide.href;
    position.textContent = `0${active + 1} / 0${slides.length}`;

    slideAnimation?.cancel();
    if (!reducedMotion.matches && copy.animate) {
      slideAnimation = copy.animate(
        [{ opacity: 0.55, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
        { duration: 280, easing: 'ease-out' }
      );
    }
  }

  document.querySelector('#homeBannerPrev').addEventListener('click', () => changeSlide(-1));
  document.querySelector('#homeBannerNext').addEventListener('click', () => changeSlide(1));
  document.querySelector('#homeBannerControls').hidden = false;

})();
