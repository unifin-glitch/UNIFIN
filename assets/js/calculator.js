let financeChart = null;

// Gốc cố định; chọn lãi trên dư nợ giảm dần hoặc dư nợ ban đầu.
// Mặc định giữ phương pháp và đơn vị lãi suất của phiên bản trước.
function calculateLoanAmortization(principal, rate, months, unit = 'year', method = 'declining') {
  const monthlyRate = rate / 100 / (unit === 'year' ? 12 : 1);
  const principalMonthly = principal / months;
  let exactInterestTotal = 0;
  let paidPrincipal = 0;
  let totalInterest = 0;
  const schedule = [];

  for (let i = 1; i <= months; i++) {
    const interestBase = method === 'flat' ? principal : principal * (months - i + 1) / months;
    exactInterestTotal += interestBase * monthlyRate;

    // Làm tròn lũy kế đến đồng để tổng từng dòng khớp với tổng khoản vay.
    const cumulativePrincipal = i === months ? principal : Math.round(principalMonthly * i);
    const cumulativeInterest = Math.round(exactInterestTotal);
    const principalPaid = cumulativePrincipal - paidPrincipal;
    const interestPaid = cumulativeInterest - totalInterest;
    paidPrincipal = cumulativePrincipal;
    totalInterest = cumulativeInterest;

    schedule.push({
      period: i,
      principalPaid,
      interestPaid,
      totalPayment: principalPaid + interestPaid,
      balance: principal - paidPrincipal
    });
  }
  return { principal, totalInterest, totalPayment: principal + totalInterest, schedule };
}

// Hỗ trợ cả dấu phẩy và dấu chấm thập phân, không cắt bớt chữ số.
function parseLoanRate(value) {
  const normalized = String(value).trim().replace(',', '.');
  return /^\d+(?:\.\d{1,6})?$/.test(normalized) ? Number(normalized) : NaN;
}

// Vẽ biểu đồ trực quan (Tự động đổi màu theo Sáng / Tối)
function renderFinancialChart(labels, principalData, interestData, themeChanged = false) {
  const ctx = document.getElementById('financeChart');
  const missing = document.getElementById('chartUnavailable');
  const canRender = Boolean(ctx && window.Chart);
  missing.hidden = canRender;
  if (ctx) ctx.parentElement.hidden = !canRender;
  if (!canRender) return;

  if (financeChart && !themeChanged) {
    financeChart.data.labels = labels;
    financeChart.data.datasets[0].data = principalData;
    financeChart.data.datasets[1].data = interestData;
    financeChart.update('none');
    return;
  }
  if (financeChart) financeChart.destroy();

  // Kiểm tra trạng thái Dark Mode để phối màu chữ và lưới
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#d8e1ef' : '#546174';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  financeChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Gốc phải trả',
          data: principalData,
          backgroundColor: isDark ? '#869ac9' : '#344977',
          stack: 'Stack 0',
          borderRadius: 4
        },
        {
          label: 'Lãi phải trả',
          data: interestData,
          backgroundColor: isDark ? '#ffa5c7' : '#d94983',
          stack: 'Stack 0',
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      animation: false,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: textColor, font: { weight: '600' } }
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              return `${context.dataset.label}: ${formatVND(context.raw)}`;
            }
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          ticks: { color: textColor },
          grid: { color: gridColor }
        },
        y: {
          stacked: true,
          ticks: {
            color: textColor,
            callback: function (val) {
              return formatVND(val);
            }
          },
          grid: { color: gridColor }
        }
      }
    }
  });
}

// Khởi chạy khi tài liệu tải xong
document.addEventListener('DOMContentLoaded', function () {
  const loanForm = document.getElementById('loanCalculatorForm');
  if (!loanForm) return;

  const amountInput = document.getElementById('loanAmount');
  const rateInput = document.getElementById('loanRate');
  const amountSlider = document.getElementById('loanAmountSlider');
  const resultBox = document.getElementById('calcResultBox');
  const details = document.getElementById('loanDetails');
  const detailsHeading = document.getElementById('loanDetailsHeading');
  const draftNotice = document.getElementById('loanDraftNotice');
  const rateLabel = document.getElementById('loanRateLabel');
  const rateHelp = document.getElementById('loanRateHelp');
  const rateError = document.getElementById('loanRateError');
  const methodHelp = document.getElementById('loanMethodHelp');
  const resultNote = document.getElementById('loanResultNote');
  let lastResult;
  let pendingFrame;

  function redrawChart(themeChanged = false) {
    if (!lastResult) return;
    const schedule = lastResult.schedule;
    renderFinancialChart(
      schedule.map(row => `Kỳ ${row.period}`),
      schedule.map(row => row.principalPaid),
      schedule.map(row => row.interestPaid),
      themeChanged
    );
  }

  function updateSlider(value) {
    amountSlider.value = value;
    const min = Number(amountSlider.min);
    const max = Number(amountSlider.max);
    const progress = (amountSlider.valueAsNumber - min) / (max - min);
    amountSlider.style.setProperty('--loan-fill', `${progress * 100}%`);
    amountSlider.setAttribute('aria-valuetext', formatVND(amountSlider.value));
  }

  function validateRate() {
    const unit = loanForm.elements.loanRateUnit.value;
    const method = loanForm.elements.loanMethod.value;
    const monthly = unit === 'month';
    const max = monthly ? 10 : 120;
    const rate = parseLoanRate(rateInput.value);
    const unitLabel = monthly ? 'tháng' : 'năm';
    rateLabel.textContent = `Lãi suất ${unitLabel}`;
    rateHelp.textContent = `Nhập từ 0 đến ${max}%/${unitLabel} (mô phỏng). Chấp nhận dấu phẩy hoặc dấu chấm thập phân.`;
    methodHelp.textContent = method === 'flat'
      ? 'Gốc cố định; tiền lãi mỗi kỳ tính trên số tiền vay ban đầu.'
      : 'Gốc cố định; tiền lãi tính trên số dư đầu mỗi kỳ.';
    const message = !Number.isFinite(rate) || rate < 0 || rate > max
      ? `Vui lòng nhập lãi suất hợp lệ từ 0 đến ${max}%/${unitLabel} (tối đa 6 chữ số thập phân).` : '';
    rateInput.setCustomValidity(message);
    rateInput.setAttribute('aria-invalid', String(Boolean(message)));
    rateError.textContent = message;
    rateError.hidden = !message;
    return rate;
  }

  function runCalculation() {
    const rate = validateRate();
    const isValid = loanForm.checkValidity();
    draftNotice.hidden = isValid || !lastResult;
    if (!isValid) return;

    const amount = MoneyInput.number(amountInput);
    const unit = loanForm.elements.loanRateUnit.value;
    const method = loanForm.elements.loanMethod.value;
    const months = Number(loanForm.elements.loanMonths.value);
    const result = calculateLoanAmortization(amount, rate, months, unit, method);
    lastResult = result;

    document.getElementById('loanPaymentHeading').textContent = method === 'flat' ? 'Ước tính trả mỗi kỳ' : 'Ước tính trả kỳ đầu';
    document.getElementById('resFirstPayment').textContent = formatVND(result.schedule[0].totalPayment);
    document.getElementById('resLastPayment').textContent = formatVND(result.schedule[months - 1].totalPayment);
    document.getElementById('loanAppliedTerms').textContent =
      `${formatVND(amount)} · ${months} tháng · ${rate.toLocaleString('vi-VN', {maximumFractionDigits: 6})}%/${unit === 'month' ? 'tháng' : 'năm'}`;
    document.getElementById('loanAppliedMethod').textContent = method === 'flat' ? 'Lãi trên dư nợ ban đầu' : 'Gốc cố định · Lãi trên dư nợ giảm dần';
    resultNote.textContent = (method === 'flat' ? 'Tiền lãi mỗi kỳ tính trên số tiền vay ban đầu.' : 'Tiền lãi giảm theo dư nợ còn lại.') + ' Mô phỏng theo tháng, chưa bao gồm phí; không phải lịch trả nợ chính thức.';
    document.getElementById('resTotalPrincipal').textContent = formatVND(result.principal);
    document.getElementById('resTotalInterest').textContent = formatVND(result.totalInterest);
    document.getElementById('resTotalPayment').textContent = formatVND(result.totalPayment);

    // Điền bảng chi trả từng kỳ
    const tableBody = document.getElementById('scheduleTableBody');
    if (tableBody) {
      tableBody.innerHTML = result.schedule.map(row => `
        <tr>
          <th scope="row">Kỳ ${row.period}</th>
          <td>${formatVND(row.principalPaid)}</td>
          <td class="text-danger">${formatVND(row.interestPaid)}</td>
          <td class="font-weight-bold text-success">${formatVND(row.totalPayment)}</td>
          <td>${formatVND(row.balance)}</td>
        </tr>
      `).join('');
    }

    resultBox.hidden = false;
    details.hidden = false;
    redrawChart();
  }

  function queueCalculation() {
    if (pendingFrame !== undefined) return;
    pendingFrame = requestAnimationFrame(() => {
      pendingFrame = undefined;
      runCalculation();
    });
  }

  loanForm.addEventListener('input', event => {
    if (event.target === amountSlider) MoneyInput.set(amountInput, amountSlider.value);
    validateRate();
    if (Number.isFinite(MoneyInput.number(amountInput))) updateSlider(MoneyInput.number(amountInput));
    queueCalculation();
  });

  loanForm.addEventListener('change', queueCalculation);
  loanForm.addEventListener('submit', event => {
    event.preventDefault();
    if (pendingFrame !== undefined) cancelAnimationFrame(pendingFrame);
    pendingFrame = undefined;
    runCalculation();
    detailsHeading.focus({ preventScroll: true });
    details.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  });

  window.addEventListener('themeChanged', () => redrawChart(true));
  updateSlider(MoneyInput.number(amountInput));
  runCalculation();
});
