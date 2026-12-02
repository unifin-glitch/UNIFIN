(() => {
  const form = document.getElementById('goalForm');
  const inputs = [...form.querySelectorAll('input')];
  const name = form.elements.goalName;
  const progress = document.getElementById('goalProgress');
  const status = document.getElementById('saveStatus');
  const legacyKey = 'unifin_savings_plan_v1';
  const isTuition = form.dataset.plan === 'tuition';
  const storageKey = isTuition ? 'unifin_tuition_plan_v2' : 'unifin_savings_plan_v2';
  const goal = new URLSearchParams(location.search).get('goal');
  if (!isTuition && goal === 'tuition') {
    location.replace('tuition.html');
    return;
  }
  function render() {
    name.setCustomValidity(name.value.trim() ? '' : 'Hãy đặt tên cho mục tiêu.');
    const valid = inputs.every(field => field.validity.valid);
    const {target, saved, months} = form.elements;
    const missing = Math.max(0, MoneyInput.number(target) - MoneyInput.number(saved));
    const completion = Math.min(100, 100 * MoneyInput.number(saved) / MoneyInput.number(target));
    document.getElementById('goalHeading').textContent = name.value.trim() || (isTuition ? 'Kế hoạch học phí' : 'Mục tiêu của bạn');
    document.getElementById('perMonth').textContent = valid ? formatVND(Math.ceil(missing / months.valueAsNumber)) : '—';
    document.getElementById('missing').textContent = valid ? 'Còn thiếu ' + formatVND(missing) : 'Nhập thông tin để xem kết quả.';
    progress.value = valid ? completion : 0;
    document.getElementById('percent').textContent = valid ? (missing === 0 ? 'Đã đạt mục tiêu' : 'Đã đạt ' + Math.floor(completion) + '%') : '';
  }
  function applyValues(values) {
    for (const field of inputs) {
      if (field.hasAttribute('data-money')) MoneyInput.set(field, values[field.id]);
      else field.value = values[field.id];
    }
    render();
  }

  document.getElementById('loadSavedPlan').addEventListener('click', () => {
    try {
      let stored = JSON.parse(localStorage.getItem(storageKey));
      if (!stored) {
        const legacy = JSON.parse(localStorage.getItem(legacyKey));
        if (legacy && (legacy.preset === 'tuition') === isTuition) stored = legacy;
      }
      if (!stored || !inputs.every(field => typeof stored[field.id] === 'string')) {
        status.textContent = 'Chưa có kế hoạch đã lưu trên trình duyệt này.';
        return;
      }
      const draft = Object.fromEntries(inputs.map(field => [field.id, field.value]));
      applyValues(stored);
      if (inputs.every(field => field.validity.valid)) {
        status.textContent = 'Đã mở kế hoạch đã lưu trên trình duyệt này.';
      } else {
        applyValues(draft);
        status.textContent = 'Kế hoạch đã lưu có dữ liệu không hợp lệ.';
      }
    } catch {
      status.textContent = 'Chưa thể mở kế hoạch đã lưu trên trình duyệt này.';
    }
  });
  form.addEventListener('input', () => {
    render();
    status.textContent = 'Thay đổi chưa được lưu.';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      const values = Object.fromEntries(inputs.map(field => [field.id, field.hasAttribute('data-money') ? String(MoneyInput.number(field)) : field.value.trim()]));
      localStorage.setItem(storageKey, JSON.stringify(values));
      status.textContent = 'Đã lưu kế hoạch trên trình duyệt này.';
    } catch { status.textContent = 'Trình duyệt chưa cho phép lưu kế hoạch.'; }
  });
  render();
})();
