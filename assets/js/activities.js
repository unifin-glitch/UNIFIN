// Các hoạt động nhỏ mang tính giáo dục, không sử dụng dữ liệu cá nhân.
document.addEventListener('DOMContentLoaded', function () {
  const quizForm = document.getElementById('financeQuizForm');
  if (!quizForm) return;

  const quiz = [
    {q:'Theo cách chia ngân sách 50/30/20, phần 50% thường dành cho gì?', options:['Nhu cầu thiết yếu','Mua sắm tùy thích','Chỉ để đầu tư'], answer:0, explanation:'Trong khung tham khảo này, 50% dành cho nhu cầu thiết yếu; tỷ lệ có thể thay đổi theo hoàn cảnh.'},
    {q:'Với khoản vay trả gốc cố định, lãi theo dư nợ giảm dần thường tính trên gì?', options:['Số tiền vay ban đầu ở mọi kỳ','Dư nợ còn lại đầu kỳ','Tổng lãi của cả năm'], answer:1, explanation:'Tiền lãi kỳ này dựa trên dư nợ còn lại đầu kỳ và lãi suất áp dụng.'},
    {q:'Khi nhận tin nhắn yêu cầu gửi mã OTP để xác minh tài khoản, bạn nên làm gì?', options:['Gửi ngay để tránh bị khóa','Chỉ gửi khi người gửi nói là ngân hàng','Không gửi OTP, kiểm tra qua kênh chính thức'], answer:2, explanation:'Không cung cấp OTP hoặc mã xác thực cho người khác.'},
    {q:'Đối với khoản vay mô phỏng 12 triệu đồng, trả gốc đều trong 12 tháng, gốc mỗi tháng là bao nhiêu?', options:['1 triệu đồng','12 triệu đồng','120 nghìn đồng'], answer:0, explanation:'Gốc cố định mỗi tháng = 12.000.000 / 12 = 1.000.000 đồng, chưa xét làm tròn.'},
    {q:'Mục đích chính của quỹ dự phòng là gì?', options:['Chi hết tiền mỗi tháng','Ứng phó khoản chi bất ngờ','Thay thế việc theo dõi chi tiêu'], answer:1, explanation:'Quỹ dự phòng hỗ trợ khi xuất hiện khoản chi không nằm trong kế hoạch.'}
  ];
  const quizQuestions = document.getElementById('quizQuestions');
  const result = document.getElementById('quizResult');
  quiz.forEach((item,index) => {
    const section=document.createElement('fieldset');
    section.className='mb-4 pb-3 border-bottom';
    const legend=document.createElement('legend');
    legend.className='h6 font-weight-bold';
    legend.textContent=(index+1)+'. '+item.q;
    section.appendChild(legend);
    item.options.forEach((opt,oi) => {
      const wrap=document.createElement('div'); wrap.className='form-check mb-2';
      const input=document.createElement('input'); input.type='radio';
      input.className='form-check-input'; input.name='question-'+index;
      input.value=String(oi); input.id='q'+index+'o'+oi;
      const label=document.createElement('label'); label.htmlFor=input.id;
      label.className='form-check-label';label.textContent=opt;
      wrap.append(input,label);section.appendChild(wrap);
    });
    quizQuestions.appendChild(section);
  });
  quizForm.addEventListener('submit',function(e){
    e.preventDefault();
    const answers=quiz.map((_,i)=>quizForm.querySelector('input[name="question-'+i+'"]:checked'));
    if(answers.some(x=>!x)){
      result.className='alert alert-warning mt-3';
      result.textContent='Vui lòng chọn câu trả lời cho đủ 5 câu trước khi chấm điểm.';
      return;
    }
    let score=0;
    const explanations=[];
    answers.forEach((input,i)=>{
      const correct=Number(input.value)===quiz[i].answer;
      if(correct)score++;
      explanations.push('Câu '+(i+1)+': '+(correct?'Đúng. ':'Chưa đúng. ')+quiz[i].explanation);
    });
    result.className='alert alert-info mt-3';
    result.replaceChildren();
    const strong=document.createElement('strong');
    strong.textContent='Kết quả: '+score+'/'+quiz.length+' câu đúng.';
    result.appendChild(strong);
    const ul=document.createElement('ul');ul.className='mt-2 mb-0 pl-3';
    explanations.forEach(line=>{const li=document.createElement('li');li.textContent=line;ul.appendChild(li);});
    result.appendChild(ul);
  });
  quizForm.addEventListener('reset',()=>{result.replaceChildren();result.className='mt-3';});

  const tasks=[
    'Ghi lại những khoản chi trong ngày, không cần ghi thông tin cá nhân.',
    'Phân loại khoản chi thành thiết yếu và không thiết yếu.',
    'Chọn một khoản có thể giảm nếu cần.',
    'Viết mục tiêu tiết kiệm nhỏ cho tuần này.',
    'Tìm hiểu sự khác nhau giữa tiền gốc và tiền lãi.',
    'Nhắc lại ba nguyên tắc bảo vệ mật khẩu và OTP.',
    'Tổng kết một thói quen bạn muốn duy trì tuần tới.'
  ];
  const storageKey='unifin_7day_challenge';
  let state=[];
  try {
    const parsed=JSON.parse(localStorage.getItem(storageKey)||'[]');
    state=Array.isArray(parsed)?parsed:[];
  } catch(e){state=[];}
  const container=document.getElementById('challengeTasks');
  const bar=document.getElementById('challengeBar');
  const progress=document.getElementById('challengeProgress');
  function update(){
    const count=state.filter(Boolean).length;
    bar.style.width=Math.round(count/tasks.length*100)+'%';
    bar.setAttribute('aria-valuenow',String(count));
    progress.textContent='Đã hoàn thành '+count+'/'+tasks.length+' ngày';
    localStorage.setItem(storageKey,JSON.stringify(state));
  }
  tasks.forEach((task,i)=>{
    const wrap=document.createElement('div');wrap.className='custom-control custom-checkbox mb-3';
    const input=document.createElement('input');input.type='checkbox';
    input.className='custom-control-input';input.id='challenge-'+i;
    input.checked=Boolean(state[i]);
    const label=document.createElement('label');label.className='custom-control-label';
    label.htmlFor=input.id;label.textContent='Ngày '+(i+1)+': '+task;
    input.addEventListener('change',()=>{state[i]=input.checked;update();});
    wrap.append(input,label);container.appendChild(wrap);
  });
  document.getElementById('resetChallenge').addEventListener('click',()=>{
    state=[];
    container.querySelectorAll('input[type="checkbox"]').forEach(i=>{i.checked=false;});
    update();
  });
  update();
});
