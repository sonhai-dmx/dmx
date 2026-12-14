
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
  const provinceOptions = $('#provinceOptions');
  const wardOptions = $('#wardOptions');
  const wardsByProvince = new Map();
  let addressDirectory = null;
  let provinceItems = [];
  let wardItems = [];
  let provinceActiveIndex = -1;
  let wardActiveIndex = -1;
  let selectedProvince = null;
  let selectedWard = null;

  function normalizeSearch(value) {
    return String(value || '')
      .toLocaleLowerCase('vi')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  function closeList(input, list) {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function renderSearchResults(input, list, items, activeIndex, onChoose, emptyText) {
    list.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = emptyText;
      list.append(empty);
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      return;
    }

    items.forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'search-option' + (index === activeIndex ? ' active' : '');
      button.id = list.id + '-option-' + index;
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', index === activeIndex ? 'true' : 'false');
      button.textContent = item.name;
      button.addEventListener('click', () => onChoose(item));
      list.append(button);
    });

    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function filterItems(items, query) {
    const needle = normalizeSearch(query);
    if (!needle) return items;
    return items.filter(item => normalizeSearch(item.name).includes(needle));
  }

  function selectProvince(item) {
    selectedProvince = item;
    selectedWard = null;
    provinceSelect.value = item.name;
    closeList(provinceSelect, provinceOptions);
    wardSelect.value = '';
    wardSelect.disabled = false;
    wardSelect.placeholder = 'Tìm xã / phường...';
    wardItems = (wardsByProvince.get(item.code) || [])
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    wardSelect.disabled = false;
    wardSelect.placeholder = 'Tìm trong ' + item.name + '...';
    wardOptions.replaceChildren();
    closeList(wardSelect, wardOptions);
  }

  function selectWard(item) {
    selectedWard = item;
    wardSelect.value = item.name;
    closeList(wardSelect, wardOptions);
  }

  function moveActive(input, list, items, activeIndex, delta, onChoose, emptyText) {
    if (!items.length) return activeIndex;
    const next = Math.max(0, Math.min(items.length - 1, activeIndex + delta));
    renderSearchResults(input, list, items, next, onChoose, emptyText);
    const option = list.querySelectorAll('.search-option')[next];
    if (option) {
      input.setAttribute('aria-activedescendant', option.id);
      option.scrollIntoView({ block: 'nearest' });
    }
    return next;
  }

  provinceSelect.addEventListener('focus', () => {
    provinceActiveIndex = -1;
    const query = selectedProvince && provinceSelect.value === selectedProvince.name ? '' : provinceSelect.value;
    renderSearchResults(provinceSelect, provinceOptions, filterItems(provinceItems, query), provinceActiveIndex, selectProvince, 'Không tìm thấy tỉnh/thành phố.');
  });
  provinceSelect.addEventListener('input', () => {
    provinceActiveIndex = -1;
    selectedProvince = null;
    selectedWard = null;
    wardSelect.value = '';
    wardSelect.disabled = true;
    wardSelect.placeholder = 'Chọn tỉnh trước...';
    wardItems = [];
    closeList(wardSelect, wardOptions);
    renderSearchResults(provinceSelect, provinceOptions, filterItems(provinceItems, provinceSelect.value), provinceActiveIndex, selectProvince, 'Không tìm thấy tỉnh/thành phố.');
  });
  provinceSelect.addEventListener('keydown', event => {
    const matches = filterItems(provinceItems, provinceSelect.value);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      provinceActiveIndex = moveActive(provinceSelect, provinceOptions, matches, provinceActiveIndex, 1, selectProvince, 'Không tìm thấy tỉnh/thành phố.');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      provinceActiveIndex = moveActive(provinceSelect, provinceOptions, matches, provinceActiveIndex, -1, selectProvince, 'Không tìm thấy tỉnh/thành phố.');
    } else if (event.key === 'Enter' && provinceActiveIndex >= 0 && matches[provinceActiveIndex]) {
      event.preventDefault();
      selectProvince(matches[provinceActiveIndex]);
    } else if (event.key === 'Escape') {
      closeList(provinceSelect, provinceOptions);
    }
  });

  wardSelect.addEventListener('focus', () => {
    if (wardSelect.disabled) return;
    wardActiveIndex = -1;
    const query = selectedWard && wardSelect.value === selectedWard.name ? '' : wardSelect.value;
    renderSearchResults(wardSelect, wardOptions, filterItems(wardItems, query), wardActiveIndex, selectWard, 'Không tìm thấy xã/phường.');
  });
  wardSelect.addEventListener('input', () => {
    wardActiveIndex = -1;
    selectedWard = null;
    renderSearchResults(wardSelect, wardOptions, filterItems(wardItems, wardSelect.value), wardActiveIndex, selectWard, 'Không tìm thấy xã/phường.');
  });
  wardSelect.addEventListener('keydown', event => {
    const matches = filterItems(wardItems, wardSelect.value);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      wardActiveIndex = moveActive(wardSelect, wardOptions, matches, wardActiveIndex, 1, selectWard, 'Không tìm thấy xã/phường.');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      wardActiveIndex = moveActive(wardSelect, wardOptions, matches, wardActiveIndex, -1, selectWard, 'Không tìm thấy xã/phường.');
    } else if (event.key === 'Enter' && wardActiveIndex >= 0 && matches[wardActiveIndex]) {
      event.preventDefault();
      selectWard(matches[wardActiveIndex]);
    } else if (event.key === 'Escape') {
      closeList(wardSelect, wardOptions);
    }
  });

  document.addEventListener('click', event => {
    if (!$('#provincePicker').contains(event.target)) closeList(provinceSelect, provinceOptions);
    if (!$('#wardPicker').contains(event.target)) closeList(wardSelect, wardOptions);
  });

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
      provinceItems = directory.provinces
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      directory.wards.forEach(item => {
        if (!wardsByProvince.has(item.provinceCode)) wardsByProvince.set(item.provinceCode, []);
        wardsByProvince.get(item.provinceCode).push(item);
      });
      provinceSelect.disabled = false;
      provinceSelect.placeholder = 'Tìm tỉnh / thành phố...';
      wardSelect.disabled = true;
      wardSelect.placeholder = 'Chọn tỉnh trước...';
    })
    .catch(() => {
      provinceSelect.placeholder = 'Không tải được danh mục địa chỉ';
      wardSelect.placeholder = 'Vui lòng tải lại trang';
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
      province: selectedProvince ? selectedProvince.name : '',
      province_code: selectedProvince ? String(selectedProvince.code) : '',
      ward: selectedWard ? selectedWard.name : '',
      ward_code: selectedWard ? String(selectedWard.code) : '',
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
      return 'Vui lòng tìm và chọn tỉnh / thành phố từ danh sách.';
    }

    if (String(new FormData(form).get('ward') || '').trim() && !data.ward) {
      return 'Vui lòng chọn xã / phường từ danh sách hoặc xóa nội dung tìm kiếm.';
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

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let response;
    try {
      response = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: controller.signal
      });
    } catch (cause) {
      if (cause.name === 'AbortError') throw new Error('Hệ thống phản hồi chậm. Vui lòng kiểm tra kết nối và thử lại.');
      throw new Error('Không kết nối được máy chủ. Vui lòng thử lại.');
    } finally {
      clearTimeout(timeout);
    }
    const result = await response.json().catch(() => ({}));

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

  const requestedCategory = new URLSearchParams(location.search).get("category") || $("#categoryGrid").dataset.prefillCategory || "";
  if (requestedCategory && categories[requestedCategory]) {
    const categoryButton = $("#categoryGrid .category[data-category=\"" + requestedCategory + "\"]");
    if (categoryButton) {
      categoryButton.classList.add("selected");
      selectedCategory = requestedCategory;
      $("#next1").disabled = false;
    }
  }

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
    selectedProvince = null;
    selectedWard = null;
    provinceActiveIndex = -1;
    wardActiveIndex = -1;
    provinceSelect.value = '';
    wardSelect.value = '';
    wardSelect.disabled = true;
    wardSelect.placeholder = 'Chọn tỉnh trước...';
    closeList(provinceSelect, provinceOptions);
    closeList(wardSelect, wardOptions);
    provinceOptions.replaceChildren();
    wardOptions.replaceChildren();

    $$('.category').forEach(b => {
      b.classList.remove('selected');
    });

    $('#next1').disabled = true;
    $('#submitBtn').disabled = false;
    $('#submitBtn').textContent = 'Gửi yêu cầu tư vấn ✓';
    $('#dynamicQuestions').replaceChildren();
    error('');
    showStep(1);
  });

})();
