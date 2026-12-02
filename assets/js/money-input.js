/* Dinh dang so tien VND khi nhap; giu gia tri so rieng cho tinh toan. */
const MoneyInput = (() => {
  const selector = 'input[data-money]';
  const format = digits => digits.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const raw = value => /^[\d.\s]*$/.test(value) ? value.replace(/[.\s]/g, '') : null;
  function number(field) {
    const digits = raw(field.value);
    if (!digits) return NaN;
    const value = Number(digits);
    return Number.isSafeInteger(value) ? value : NaN;
  }
  function validate(field) {
    const value = number(field);
    const min = Number(field.dataset.min ?? 0);
    const max = Number(field.dataset.max ?? Number.MAX_SAFE_INTEGER);
    const step = Number(field.dataset.step ?? 1);
    let message = '';
    if (field.value !== '') {
      if (!Number.isFinite(value)) message = 'Vui lòng nhập số tiền nguyên hợp lệ.';
      else if (value < min) message = `Số tiền tối thiểu là ${format(String(min))} đ.`;
      else if (value > max) message = `Số tiền tối đa là ${format(String(max))} đ.`;
      else if ((value - min) % step !== 0) message = `Số tiền phải theo bước ${format(String(step))} đ.`;
    }
    field.setCustomValidity(message);
    return field.validity.valid;
  }
  function refresh(field, preserveCaret = false) {
    const before = field.value;
    const digits = raw(before);
    if (digits !== null) {
      const start = field.selectionStart ?? before.length;
      const digitsBefore = before.slice(0, start).replace(/\D/g, '').length;
      const formatted = format(digits);
      if (formatted !== before) {
        field.value = formatted;
        if (preserveCaret) {
          let pos = 0, count = 0;
          while (pos < formatted.length && count < digitsBefore) {
            if (/\d/.test(formatted[pos])) count++;
            pos++;
          }
          field.setSelectionRange(pos, pos);
        }
      }
    }
    validate(field);
  }
  function set(field, value) {
    field.value = String(value ?? '');
    refresh(field);
  }
  function init(field) {
    refresh(field);
    field.addEventListener('input', () => refresh(field, true));
    // Xoa chu so ngay canh dau phan cach thay vi xoa dau cham roi hien lai.
    field.addEventListener('keydown', event => {
      const pos = field.selectionStart;
      if (pos !== field.selectionEnd) return;
      const left = event.key === 'Backspace' && field.value[pos - 1] === '.' && pos > 1;
      const right = event.key === 'Delete' && field.value[pos] === '.' && pos + 1 < field.value.length;
      if (!left && !right) return;
      event.preventDefault();
      field.setRangeText('', left ? pos - 2 : pos, left ? pos : pos + 2, 'start');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    if (field.form) field.form.addEventListener('reset', () => queueMicrotask(() => refresh(field)));
  }
  document.querySelectorAll(selector).forEach(init);
  return { number, set, refresh };
})();
