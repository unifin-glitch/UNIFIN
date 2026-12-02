// Bộ quy tắc kiểm tra tính hợp lệ (Regex & độ dài)
const ValidationRules = {
  isValidName: (name) => name.trim().length >= 3,
  isValidEmail: (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()),
  isValidPhone: (phone) => /^(0|\+?84)[35789]\d{8}$/.test(phone.trim())
};

// Hiển thị phản hồi lỗi chuẩn giao diện Bootstrap 4
function showInputError(inputElem, message) {
  inputElem.classList.remove('is-valid');
  inputElem.classList.add('is-invalid');
  const parent = inputElem.closest('.form-group') || inputElem.parentElement;
  const feedback = parent ? parent.querySelector('.invalid-feedback') : null;
  if (feedback && message) {
    feedback.innerText = message;
  }
}

// Hiển thị trạng thái thành công
function showInputSuccess(inputElem) {
  inputElem.classList.remove('is-invalid');
  inputElem.classList.add('is-valid');
}

// Kiểm tra chi tiết từng trường nhập liệu
function validateField(inputElem) {
  const id = inputElem.id;
  const type = inputElem.type;
  const val = inputElem.value;

  // 1. Kiểm tra trường bắt buộc đối với Checkbox
  if (type === 'checkbox') {
    if (inputElem.hasAttribute('required') && !inputElem.checked) {
      showInputError(inputElem, 'Bạn cần tích chọn đồng ý để tiếp tục.');
      return false;
    }
    showInputSuccess(inputElem);
    return true;
  }

  // 2. Kiểm tra trường bắt buộc đối với ô nhập chữ thông thường
  if (inputElem.hasAttribute('required') && !val.trim()) {
    showInputError(inputElem, 'Trường này không được để trống.');
    return false;
  }

  // 3. Kiểm tra logic riêng theo từng mã ID trường dữ liệu
  if (id === 'fullName' && !ValidationRules.isValidName(val)) {
    showInputError(inputElem, 'Họ tên sinh viên phải có ít nhất 3 ký tự.');
    return false;
  }

  if (id === 'email' && !ValidationRules.isValidEmail(val)) {
    showInputError(inputElem, 'Địa chỉ email không đúng định dạng.');
    return false;
  }

  if (id === 'phone' && !ValidationRules.isValidPhone(val)) {
    showInputError(inputElem, 'Số điện thoại Việt Nam không hợp lệ (gồm 10 chữ số).');
    return false;
  }

  if (id === 'consultQuestion' && val.trim().length < 10) {
    showInputError(inputElem, 'Nội dung tư vấn phải có ít nhất 10 ký tự.');
    return false;
  }

  showInputSuccess(inputElem);
  return true;
}

// Khởi tạo trình lắng nghe sự kiện
document.addEventListener('DOMContentLoaded', function () {
  // Hỗ trợ cả 2 kiểu viết ID form để tránh lệch mã nguồn giữa các file
  const contactForm = document.getElementById('unifinContactForm') || document.getElementById('UniFinContactForm');
  if (!contactForm) return;

  const context = new URLSearchParams(location.search);
  if (context.get('topic') === 'product') {
    document.getElementById('serviceSelect').value = 'product';
    const name = context.get('product');
    if (name) {
      document.getElementById('consultQuestion').value = 'Tôi muốn tìm hiểu sản phẩm mô phỏng ' + name.slice(0, 160) + '.';
    }
  }


  const inputs = contactForm.querySelectorAll('input, select, textarea');

  // Lắng nghe sự kiện rời chuột (blur) và thay đổi giá trị (input/change)
  inputs.forEach(input => {
    input.addEventListener('blur', () => validateField(input));
    input.addEventListener(input.type === 'checkbox' ? 'change' : 'input', () => {
      if (input.classList.contains('is-invalid')) {
        validateField(input);
      }
    });
  });

  // Bắt sự kiện gửi form
  contactForm.addEventListener('submit', function (e) {
    e.preventDefault();
    let isAllValid = true;

    inputs.forEach(input => {
      if (!validateField(input)) {
        isAllValid = false;
      }
    });

    if (isAllValid) {
      const formData = {
        fullName: document.getElementById('fullName').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        service: document.getElementById('serviceSelect')?.value || 'saving',
        financialGoal: document.getElementById('financialGoal')?.value || 'budget',
        question: document.getElementById('consultQuestion')?.value.trim() || '',
        preferredContact: document.getElementById('preferredContact')?.value || 'email',
        submittedAt: new Date().toISOString()
      };

      // Lưu trữ dạng mảng tích lũy nhiều bản ghi vào localStorage
      const existingLeads = JSON.parse(localStorage.getItem('unifin_leads') || '[]');
      existingLeads.push(formData);
      localStorage.setItem('unifin_leads', JSON.stringify(existingLeads));

      // Hiển thị banner thành công và cuộn đến thông báo
      const alertBox = document.getElementById('formSuccessAlert');
      if (alertBox) {
        alertBox.classList.remove('d-none');
        alertBox.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
      }

      // Làm mới form và gỡ các viền trạng thái
      contactForm.reset();
      inputs.forEach(i => {
        i.classList.remove('is-valid');
        i.classList.remove('is-invalid');
      });
    }
  });
});