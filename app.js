
(() => {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  const form = $('#leadForm');

  const categories = {
    tv: {
      label: 'Ti vi',
      fields: [
        ['size', 'Kích thước màn hình', ['32 inch', '43 inch', '50 inch', '55 inch', '65 inch', '75 inch trở lên', 'Chưa rõ']],
        ['resolution', 'Độ phân giải', ['Full HD', '4K', '8K', 'Chưa rõ']],
        ['tv_type', 'Loại TV', ['Smart TV', 'Android TV', 'QLED', 'OLED', 'LED thường', 'Chưa rõ']],
        ['usage', 'Nhu cầu sử dụng', ['Xem truyền hình', 'YouTube / phim', 'Chơi game', 'Kết hợp nhiều nhu cầu']]
      ]
    },

    fridge: {
      label: 'Tủ lạnh',
      fields: [
        ['capacity', 'Dung tích mong muốn', ['Dưới 200L', '200–300L', '300–450L', 'Trên 450L', 'Chưa rõ']],
        ['fridge_type', 'Kiểu tủ', ['Ngăn đá trên', 'Ngăn đá dưới', 'Side-by-Side', 'Multi Door', 'Chưa rõ']],
        ['family', 'Số người sử dụng', ['1–2 người', '3–4 người', '5–6 người', 'Trên 6 người']],
        ['space', 'Không gian đặt tủ', ['Nhỏ / hẹp', 'Thông thường', 'Rộng rãi', 'Chưa đo']]
      ]
    },

    washer: {
      label: 'Máy giặt',
      fields: [
        ['load', 'Khối lượng giặt', ['8kg', '9kg', '10kg', '11–12kg', 'Trên 12kg', 'Chưa rõ']],
        ['washer_type', 'Kiểu máy', ['Cửa trên', 'Cửa trước', 'Máy giặt sấy', 'Chưa rõ']],
        ['family', 'Số người sử dụng', ['1–2 người', '3–4 người', '5–6 người', 'Trên 6 người']],
        ['priority_wash', 'Ưu tiên', ['Giặt nhanh', 'Tiết kiệm điện nước', 'Giặt sạch / bảo vệ vải', 'Có sấy']]
      ]
    },

    ac: {
      label: 'Điều hòa',
      fields: [
        ['capacity', 'Công suất', ['9.000 BTU', '12.000 BTU', '18.000 BTU', '24.000 BTU', 'Chưa rõ']],
        ['room_area', 'Diện tích phòng', ['Dưới 15m²', '15–20m²', '20–30m²', '30–40m²', 'Trên 40m²', 'Chưa đo']],
        ['inverter', 'Công nghệ', ['Inverter', 'Không Inverter', 'Chưa rõ']],
        ['installation', 'Nhu cầu lắp đặt', ['Lắp mới', 'Thay máy cũ', 'Chỉ mua máy']]
      ]
    },

    purifier: {
      label: 'Máy lọc nước',
      fields: [
        ['purifier_type', 'Loại máy quan tâm', ['RO', 'Nano', 'Tủ đứng', 'Để gầm / để bàn', 'Chưa rõ']],
        ['water_use', 'Nhu cầu sử dụng', ['Uống trực tiếp', 'Nấu ăn và sinh hoạt', 'Gia đình đông người', 'Văn phòng']],
        ['location', 'Vị trí lắp đặt', ['Bếp', 'Phòng khách', 'Văn phòng', 'Chưa xác định']]
      ]
    },

    other: {
      label: 'Điện máy khác',
      fields: [
        ['other_product', 'Sản phẩm cần tư vấn', ['Máy sấy quần áo', 'Lò vi sóng', 'Nồi chiên không dầu', 'Máy hút bụi', 'Máy lọc không khí', 'Thiết bị khác']],
        ['other_need', 'Nhu cầu chính', ['Thay sản phẩm cũ', 'Mua mới', 'Tìm hiểu / so sánh']]
      ]
    }
  };

  let selectedCategory = '';
  let currentStep = 1;

  const provinceSelect = $('#province');
  const wardSelect = $('#ward');
  const wardsByProvince = new Map();
  let addressDirectory = null;

  provinceSelect.disabled = true;
  wardSelect.disabled = true;

  function resetWardOptions(message) {
    wardSelect.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = message;
    wardSelect.append(placeholder);
    wardSelect.value = '';
  }

  fetch('vietnam-admin-units.json', { cache: 'force-cache' })
    .then(response => {
      if (!response.ok) throw new Error('Không tải được danh mục địa chỉ.');
      return response.json();
    })
    .then(directory => {
      if (!Array.isArray(directory.provinces) || !Array.isArray(directory.wards)) {
        throw new Error('Danh mục địa chỉ không đúng định dạng.');
      }

      addressDirectory = directory;
      directory.wards.forEach(item => {
        if (!wardsByProvince.has(item.provinceCode)) wardsByProvince.set(item.provinceCode, []);
        wardsByProvince.get(item.provinceCode).push(item);
      });

      directory.provinces
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
        .forEach(item => {
          const option = document.createElement('option');
          option.value = item.name;
          option.textContent = item.name;
          option.dataset.code = item.code;
          provinceSelect.append(option);
        });

      provinceSelect.disabled = false;
      resetWardOptions('Chọn xã/phường (không bắt buộc)');
    })
    .catch(() => {
      resetWardOptions('Danh mục địa chỉ chưa tải được');
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'Vui lòng tải lại trang';
      wardSelect.append(option);
    });

  provinceSelect.addEventListener('change', () => {
    const selected = provinceSelect.selectedOptions[0];
    const provinceCode = selected && selected.dataset.code;
    resetWardOptions(provinceCode ? 'Chọn xã/phường (không bắt buộc)' : 'Chọn tỉnh/thành phố trước');

    if (!provinceCode || !addressDirectory) {
      wardSelect.disabled = true;
      return;
    }

    const options = (wardsByProvince.get(provinceCode) || [])
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));

    options.forEach(item => {
      const option = document.createElement('option');
      option.value = item.name;
      option.textContent = item.name;
      option.dataset.code = item.code;
      wardSelect.append(option);
    });

    wardSelect.disabled = false;
  });

  function renderQuestions() {
    const target = $('#dynamicQuestions');
    target.replaceChildren();

    const config = categories[selectedCategory];

    const title = document.createElement('div');
    title.className = 'selected-summary';
    title.innerHTML = `<b>Danh mục đã chọn: ${config.label}</b>`;
    target.append(title);

    const grid = document.createElement('div');
    grid.className = 'question-grid';

    config.fields.forEach(([name, label, options]) => {
      const wrap = document.createElement('label');
      wrap.textContent = label;

      const select = document.createElement('select');
      select.name = `spec_${name}`;

      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = 'Chọn phương án';
      select.append(placeholder);

      options.forEach(v => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = v;
        select.append(o);
      });

      wrap.append(select);
      grid.append(wrap);
    });

    target.append(grid);
  }

  function showStep(step) {
    currentStep = step;

    $$('.step').forEach(el => {
      el.classList.toggle('active', Number(el.dataset.step) === step);
    });

    $('#stepLabel').textContent =
      step === 4 ? 'Hoàn tất' : `Bước ${step}/3`;

    $('#progressBar').style.width =
      step === 4 ? '100%' : `${step / 3 * 100}%`;

    if (step !== 4) {
      $('#consult').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  }

  function error(message) {
    $('#formMessage').textContent = message;
  }

  function getData() {
    const fd = new FormData(form);
    const specs = {};

    for (const [k, v] of fd.entries()) {
      if (k.startsWith('spec_') && v) {
        specs[k.slice(5)] = v;
      }
    }

    return {
      category: selectedCategory,
      category_label: categories[selectedCategory].label,
      specs,
      budget: fd.get('budget') || '',
      purpose: fd.get('purpose') || '',
      purchase_time: fd.get('purchase_time') || '',
      brand: fd.get('brand') || '',
      priorities: fd.getAll('priorities'),
      note: fd.get('note') || '',
      name: String(fd.get('name') || '').trim(),
      phone: String(fd.get('phone') || '').replace(/\D/g, ''),
      province: fd.get('province') || '',
      ward: String(fd.get('ward') || '').trim(),
      hamlet: '',
      address: String(fd.get('address') || '').trim(),
      consent: fd.get('consent') === 'on',
      website: fd.get('website') || '',
      source: location.href,
      utm: Object.fromEntries(new URLSearchParams(location.search))
    };
  }

  function validate(data) {
    if (!selectedCategory) {
      return 'Vui lòng chọn danh mục sản phẩm.';
    }

    if (data.name.length < 2) {
      return 'Vui lòng nhập họ tên hợp lệ.';
    }

    if (!/^0\d{9}$/.test(data.phone)) {
      return 'Số điện thoại cần gồm 10 chữ số và bắt đầu bằng 0.';
    }

    if (!data.province) {
      return 'Vui lòng chọn tỉnh / thành phố.';
    }

    if (!data.consent) {
      return 'Bạn cần đồng ý để nhân viên liên hệ tư vấn.';
    }

    return '';
  }

  async function sendLead(data) {
    const cfg = window.DMX_CONFIG || {};

    if (cfg.DEMO_MODE) {
      console.info(
        '[DMX DEMO] Form hợp lệ, dữ liệu chưa được gửi lên máy chủ:',
        data
      );

      return {
        demo: true,
        reference: 'DEMO-' + Date.now().toString().slice(-7)
      };
    }

    if (!cfg.API_ENDPOINT) {
      throw new Error('Chưa cấu hình API_ENDPOINT.');
    }

    /*
     * Gửi text/plain để tránh CORS preflight
     * khi gọi Google Apps Script từ trình duyệt.
     */
    const response = await fetch(cfg.API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok || !result.ok) {
      throw new Error(
        result.error || 'Không gửi được yêu cầu. Vui lòng thử lại.'
      );
    }

    return result;
  }

  $$('#categoryGrid .category').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('#categoryGrid .category').forEach(b => {
        b.classList.remove('selected');
      });

      btn.classList.add('selected');
      selectedCategory = btn.dataset.category;
      $('#next1').disabled = false;
    });
  });

  $('#next1').addEventListener('click', () => {
    if (!selectedCategory) return;

    renderQuestions();
    showStep(2);
  });

  $('#next2').addEventListener('click', () => {
    showStep(3);
  });

  $$('[data-back]').forEach(btn => {
    btn.addEventListener('click', () => {
      showStep(Math.max(1, currentStep - 1));
    });
  });

  $('[name="phone"]').addEventListener('input', e => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    error('');

    const data = getData();
    const problem = validate(data);

    if (problem) {
      error(problem);
      return;
    }

    if (data.website) {
      error('Không thể xử lý yêu cầu.');
      return;
    }

    const submit = $('#submitBtn');
    if (submit.disabled) return;
    submit.disabled = true;
    submit.textContent = 'Đang gửi...';

    try {
      const result = await sendLead(data);

      $('#reference').textContent = result.demo
        ? 'Mã thử nghiệm: ' + result.reference +
          ' · Chế độ DEMO: chưa lưu dữ liệu thật.'
        : 'Mã yêu cầu: ' + (result.reference || 'Đã tiếp nhận');

      showStep(4);

    } catch (err) {
      error(err.message || 'Có lỗi kết nối. Vui lòng thử lại.');

    } finally {
      submit.disabled = false;
      submit.textContent = 'Gửi yêu cầu tư vấn ✓';
    }
  });

  $('#resetBtn').addEventListener('click', () => {
    form.reset();
    selectedCategory = '';

    $$('.category').forEach(b => {
      b.classList.remove('selected');
    });

    $('#next1').disabled = true;
    $('#dynamicQuestions').replaceChildren();
    error('');
    showStep(1);
  });

})();
