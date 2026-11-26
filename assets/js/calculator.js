let financeChart = null;

// Định dạng tiền tệ VND
function formatVND(amount) {
  return new Intl.NumberFormat('vi-VN', { 
    style: 'currency', 
    currency: 'VND',
    maximumFractionDigits: 0 
  }).format(Math.round(amount));
}

// Thuật toán tính lãi theo dư nợ giảm dần
function calculateLoanAmortization(principal, annualRate, months) {
  const monthlyRate = (annualRate / 100) / 12;
  const principalMonthly = principal / months;
  let remainingBalance = principal;
  let totalInterest = 0;
  const schedule = [];

  for (let i = 1; i <= months; i++) {
    const interestMonthly = remainingBalance * monthlyRate;
    const totalMonthly = principalMonthly + interestMonthly;
    totalInterest += interestMonthly;
    remainingBalance -= principalMonthly;

    // Triệt tiêu sai số số thực ở kỳ cuối
    const finalBalance = (i === months || remainingBalance < 0) ? 0 : remainingBalance;

    schedule.push({
      period: i,
      principalPaid: principalMonthly,
      interestPaid: interestMonthly,
      totalPayment: totalMonthly,
      balance: finalBalance
    });
  }

  return {
    principal,
    totalInterest,
    totalPayment: principal + totalInterest,
    schedule
  };
}

// Vẽ biểu đồ trực quan (Tự động đổi màu theo Sáng / Tối)
function renderFinancialChart(labels, principalData, interestData) {
  const ctx = document.getElementById('financeChart');
  if (!ctx) return;

  if (financeChart) financeChart.destroy();

  // Kiểm tra trạng thái Dark Mode để phối màu chữ và lưới
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  financeChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Gốc phải trả',
          data: principalData,
          backgroundColor: isDark ? '#3b82f6' : '#0b2f64',
          stack: 'Stack 0',
          borderRadius: 4
        },
        {
          label: 'Lãi phải trả',
          data: interestData,
          backgroundColor: isDark ? '#fbbf24' : '#e59819',
          stack: 'Stack 0',
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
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
              return val >= 1000000 ? `${(val / 1000000).toFixed(1)}Tr` : val;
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

  function runCalculation(autoScroll = false) {
    const amount = parseFloat(document.getElementById('loanAmount').value);
    const rate = parseFloat(document.getElementById('loanRate').value);
    const months = parseInt(document.getElementById('loanMonths').value);

    if (isNaN(amount) || isNaN(rate) || isNaN(months)) return;

    const result = calculateLoanAmortization(amount, rate, months);

    // Điền kết quả tóm tắt
    document.getElementById('resTotalPrincipal').innerText = formatVND(result.principal);
    document.getElementById('resTotalInterest').innerText = formatVND(result.totalInterest);
    document.getElementById('resTotalPayment').innerText = formatVND(result.totalPayment);

    // Điền bảng chi trả từng kỳ
    const tableBody = document.getElementById('scheduleTableBody');
    if (tableBody) {
      tableBody.innerHTML = result.schedule.map(row => `
        <tr>
          <td class="font-weight-bold">Kỳ ${row.period}</td>
          <td>${formatVND(row.principalPaid)}</td>
          <td class="text-danger">${formatVND(row.interestPaid)}</td>
          <td class="font-weight-bold text-success">${formatVND(row.totalPayment)}</td>
          <td>${formatVND(row.balance)}</td>
        </tr>
      `).join('');
    }

    // Nạp dữ liệu vẽ biểu đồ
    const labels = result.schedule.map(r => `Kỳ ${r.period}`);
    const pArr = result.schedule.map(r => r.principalPaid);
    const iArr = result.schedule.map(r => r.interestPaid);
    renderFinancialChart(labels, pArr, iArr);

    // Mở hiển thị khung kết quả
    const resultBox = document.getElementById('calcResultBox');
    resultBox.classList.remove('d-none');

    // Tự động cuộn xuống kết quả khi dùng trên điện thoại
    if (autoScroll && window.innerWidth < 992) {
      resultBox.scrollIntoView({ behavior: 'smooth' });
    }
  }

  // Bắt sự kiện submit form
  loanForm.addEventListener('submit', function (e) {
    e.preventDefault();
    runCalculation(true);
  });

  // Tự động tính toán trước số liệu mặc định ngay khi mở trang
  runCalculation(false);

    // Lắng nghe sự kiện đổi theme từ main.js
  window.addEventListener('themeChanged', function () {
    runCalculation(false);
  });

});