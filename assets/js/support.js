(() => {
  const field = document.getElementById('faqSearch');
  const rows = [...document.querySelectorAll('.faq-row')];
  const status = document.getElementById('faqStatus');
  function normalize(text) {
    return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  }
  field.addEventListener('input', () => {
    const terms = normalize(field.value.trim()).split(/\s+/);
    const count = rows.filter(row => {
      row.hidden = !terms.every(word => normalize(row.textContent).includes(word));
      return !row.hidden;
    }).length;
    status.textContent = field.value.trim() ? (count ? count + ' câu hỏi phù hợp' : 'Chưa có câu hỏi phù hợp. Hãy thử từ khóa ngắn hơn.') : '';
  });
})();
