(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  let leads = [];
  const message = (text, error = false) => {
    const el = $('#adminMessage'); el.textContent = text; el.classList.toggle('error', error);
  };
  const safe = value => String(value || '');
  const fmtDate = value => {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? safe(value) : date.toLocaleString('vi-VN');
  };
  function renderStats() {
    const counts = { total: leads.length, fresh: 0, contacted: 0, sold: 0 };
    leads.forEach(lead => {
      if (lead.status === 'Mới') counts.fresh++;
      if (lead.status === 'Đã liên hệ' || lead.status === 'Đang tư vấn') counts.contacted++;
      if (lead.status === 'Đã mua') counts.sold++;
    });
    $('#stats').replaceChildren();
    [['Tổng khách hàng',counts.total],['Khách mới',counts.fresh],['Đang chăm sóc',counts.contacted],['Đã mua',counts.sold]].forEach(([label,value]) => {
      const card=document.createElement('div'); card.className='stat-card';
      const caption=document.createElement('span'); caption.textContent=label;
      const number=document.createElement('b'); number.textContent=value;
      card.append(caption,number); $('#stats').append(card);
    });
  }
  function renderRows() {
    const query = $('#searchInput').value.trim().toLocaleLowerCase('vi');
    const status = $('#statusFilter').value;
    const rows = leads.filter(lead => {
      const haystack = [lead.name,lead.phone,lead.reference,lead.category,lead.province,lead.ward].join(' ').toLocaleLowerCase('vi');
      return (!query || haystack.includes(query)) && (!status || lead.status === status);
    });
    const body=$('#leadRows'); body.replaceChildren();
    if (!rows.length) { const tr=document.createElement('tr'); const td=document.createElement('td'); td.colSpan=6; td.textContent='Chưa có khách hàng phù hợp.'; tr.append(td); body.append(tr); return; }
    rows.forEach(lead => {
      const tr=document.createElement('tr');
      const cells=[
        [lead.name,lead.phone+' · '+lead.reference],
        [lead.category,lead.budget],
        [[lead.address,lead.ward,lead.province].filter(Boolean).join(', ') || '—',''],
        [fmtDate(lead.created_at),''],
        [lead.status,'']
      ];
      cells.forEach(([top,bottom],index) => {
        const td=document.createElement('td');
        if(index===0){const b=document.createElement('b');b.textContent=safe(top);const small=document.createElement('small');small.textContent=safe(bottom);td.append(b,small);}
        else if(index===4){const pill=document.createElement('span');pill.className='status-pill';pill.textContent=safe(top);td.append(pill);}
        else {td.textContent=safe(top);if(bottom){const small=document.createElement('small');small.textContent=safe(bottom);td.append(small);}}
        tr.append(td);
      });
      const action=document.createElement('td');const button=document.createElement('button');button.className='row-action';button.textContent='Chi tiết';button.addEventListener('click',()=>openLead(lead));action.append(button);tr.append(action);body.append(tr);
    });
  }
  function openLead(lead) {
    $('#detailName').textContent=lead.name || 'Khách hàng';
    $('#detailMeta').textContent=[
      'Mã: '+safe(lead.reference),'Điện thoại: '+safe(lead.phone),
      'Sản phẩm: '+safe(lead.category),'Địa chỉ: '+[lead.address,lead.ward,lead.province].filter(Boolean).join(', '),
      'Ngân sách: '+safe(lead.budget),'Nguồn: '+safe(lead.source),'Tiếp nhận: '+fmtDate(lead.created_at)
    ].join('\n');
    const form=$('#editLeadForm');
    form.elements.reference.value=lead.reference;
    form.elements.status.value=lead.status || 'Mới';
    form.elements.follow_up.value=lead.follow_up || '';
    form.elements.internal_note.value=lead.internal_note || '';
    $('#leadDialog').showModal();
  }
  async function load() {
    message('Đang tải dữ liệu khách hàng...');
    try {
      const response=await fetch('/api/admin/leads',{headers:{'accept':'application/json'},cache:'no-store'});
      const result=await response.json();
      if(!response.ok || !result.ok) throw new Error(result.error || 'Không tải được dữ liệu.');
      leads=Array.isArray(result.leads)?result.leads:[];
      renderStats();renderRows();message('Đã tải '+leads.length+' khách hàng gần nhất.');
    } catch(error) { message(error.message || 'Không thể tải dữ liệu. Kiểm tra cấu hình Cloudflare Access.',true); }
  }
  $('#searchInput').addEventListener('input',renderRows);
  $('#statusFilter').addEventListener('change',renderRows);
  $('#refreshBtn').addEventListener('click',load);
  $('#cancelEdit').addEventListener('click',()=>$('#leadDialog').close());
  $('#editLeadForm').addEventListener('submit',async event=>{
    event.preventDefault();
    const form=event.currentTarget,button=$('#saveLeadBtn');
    button.disabled=true;button.textContent='Đang lưu...';
    try {
      const response=await fetch('/api/admin/update',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
        reference:form.elements.reference.value,status:form.elements.status.value,
        follow_up:form.elements.follow_up.value,internal_note:form.elements.internal_note.value
      })});
      const result=await response.json();
      if(!response.ok || !result.ok) throw new Error(result.error || 'Không lưu được.');
      $('#leadDialog').close();message('Đã cập nhật thông tin chăm sóc khách hàng.');await load();
    } catch(error) { message(error.message || 'Lỗi cập nhật.',true); }
    finally { button.disabled=false;button.textContent='Lưu cập nhật'; }
  });
  load();
})();