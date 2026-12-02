function initProductSimulation(product) {
  const form = document.getElementById('productSimulation');
  const { simulationAmount: amount, simulationOther: other, simulationRate: rate, simulationMonths: months } = form.elements;
  const isLoan = product.category === 'vay';
  const isPayment = product.category === 'thanh-toan';
  const value = document.getElementById('simulationValue');
  const title = document.getElementById('simulationResultTitle');
  const explanation = document.getElementById('simulationExplanation');
  const assumptions = document.getElementById('simulationAssumptions');

  document.getElementById('simulationAmountLabel').textContent = isLoan ? 'Số tiền vay giả định (đ)'
    : isPayment ? 'Số tiền đang có (đ)' : 'Số tiền mục tiêu (đ)';
  document.getElementById('simulationOtherLabel').textContent = isPayment ? 'Số tiền dự tính chi (đ)' : 'Số tiền đã dành (đ)';
  document.getElementById('simulationOtherField').hidden = other.disabled = isLoan;
  document.getElementById('simulationRateField').hidden = rate.disabled = !isLoan;
  document.getElementById('simulationTermField').hidden = months.disabled = isPayment;

  if (isPayment) amount.dataset.min = '0';
  assumptions.textContent = isLoan
    ? 'Gốc cố định, lãi theo dư nợ giảm dần. Phí mô phỏng thu một lần, tính trong tổng chi nhưng chưa tính trong khoản trả kỳ đầu.'
    : isPayment ? 'Phí mô phỏng được tính một lần.' : 'Góp đều mỗi tháng, chưa tính lãi.';

  function render() {
    const startingAmount = MoneyInput.number(amount);
    const secondaryAmount = MoneyInput.number(other);
    const count = months.valueAsNumber;
    if (isLoan) {
      const result = calculateLoanAmortization(startingAmount, parseLoanRate(rate.value), count);
      title.textContent = 'Gốc và lãi kỳ đầu';
      value.textContent = formatVND(result.schedule[0].totalPayment);
      explanation.textContent = 'Tổng chi gồm gốc, ' + formatVND(result.totalInterest) + ' tiền lãi và '
        + formatVND(product.fee) + ' phí là ' + formatVND(result.totalPayment + product.fee) + '.';
    } else if (isPayment) {
      const balance = startingAmount - secondaryAmount - product.fee;
      title.textContent = balance < 0 ? 'Số tiền còn thiếu' : 'Còn lại sau khoản chi';
      value.textContent = formatVND(Math.abs(balance));
      explanation.textContent = 'Tổng khoản chi và phí mô phỏng là ' + formatVND(secondaryAmount + product.fee) + '.';
    } else {
      const remaining = Math.max(0, startingAmount - secondaryAmount);
      title.textContent = 'Cần để dành mỗi tháng';
      value.textContent = formatVND(Math.ceil(remaining / count));
      explanation.textContent = remaining
        ? 'Còn thiếu ' + formatVND(remaining) + ' để đạt mục tiêu trong ' + count + ' tháng.'
        : 'Số tiền đã dành đủ để đạt mục tiêu.';
    }
  }

  function validateRate() {
    if (!isLoan) return;
    const parsed = parseLoanRate(rate.value);
    rate.setCustomValidity(rate.value && !(parsed >= 0 && parsed <= 120)
      ? 'Nhập lãi suất giả định từ 0 đến 120%/năm, tối đa 6 chữ số thập phân.' : '');
  }

  form.addEventListener('input', () => {
    validateRate();
    if (value.textContent === '—') return;
    title.textContent = 'Kết quả mô phỏng';
    value.textContent = '—';
    explanation.textContent = 'Chọn Xem kết quả để tính lại với số liệu mới.';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    render();
  });
  document.getElementById('simulationExample').addEventListener('click', () => {
    MoneyInput.set(amount, product.example.amount);
    if (isLoan) rate.value = product.example.other;
    else MoneyInput.set(other, product.example.other);
    if (!isPayment) months.value = product.example.months;
    validateRate();
    form.requestSubmit();
  });
}
