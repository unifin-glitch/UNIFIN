(() => {
  const form = document.getElementById('budgetForm');
  const income = document.getElementById('budgetIncome');
  const expenses = [...form.querySelectorAll('.budget-expenses input')];
  const label = document.getElementById('budgetLabel');
  const balance = document.getElementById('budgetBalance');
  const total = document.getElementById('budgetSpent');

  function render() {
    if (![income, ...expenses].every(input => input.validity.valid)) {
      label.textContent = 'Nhập số tiền hợp lệ cho từng ô';
      balance.textContent = '—';
      total.textContent = '';
      return;
    }

    const spent = expenses.reduce((sum, input) => sum + MoneyInput.number(input), 0);
    const difference = MoneyInput.number(income) - spent;
    label.textContent = difference < 0 ? 'Vượt ngân sách' : 'Còn lại sau chi tiêu';
    balance.textContent = formatVND(Math.abs(difference));
    total.textContent = 'Tổng chi ' + formatVND(spent);
  }

  form.addEventListener('input', render);
  form.addEventListener('submit', event => event.preventDefault());
  render();
})();
