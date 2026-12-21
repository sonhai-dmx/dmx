const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

const ALLOWED_CATEGORIES = new Set(['tv', 'fridge', 'washer', 'ac', 'purifier', 'other']);
const text = (value, max) => String(value ?? '').trim().slice(0, max);

export async function onRequestPost({ request, env }) {
  const declaredSize = Number(request.headers.get('content-length') || 0);
  if (declaredSize > 16_384) return json({ ok: false, error: 'Dữ liệu gửi lên quá lớn.' }, 413);

  let raw;
  try {
    raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 16_384) {
      return json({ ok: false, error: 'Dữ liệu gửi lên quá lớn.' }, 413);
    }
  } catch {
    return json({ ok: false, error: 'Không đọc được dữ liệu gửi lên.' }, 400);
  }

  let data;
  try { data = JSON.parse(raw); } catch {
    return json({ ok: false, error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return json({ ok: false, error: 'Thiếu dữ liệu.' }, 400);
  }
  if (text(data.website, 200)) return json({ ok: true, reference: 'IGNORED' });

  const required = ['category', 'name', 'phone', 'province'];
  for (const key of required) {
    if (!text(data[key], 200)) return json({ ok: false, error: `Thiếu trường bắt buộc: ${key}` }, 400);
  }
  if (!ALLOWED_CATEGORIES.has(text(data.category, 40))) {
    return json({ ok: false, error: 'Danh mục sản phẩm không hợp lệ.' }, 400);
  }
  const phone = text(data.phone, 30).replace(/\D/g, '');
  if (!/^0\d{9}$/.test(phone)) return json({ ok: false, error: 'Số điện thoại không hợp lệ.' }, 400);
  if (text(data.name, 80).length < 2) return json({ ok: false, error: 'Họ tên chưa hợp lệ.' }, 400);
  if (data.consent !== true) return json({ ok: false, error: 'Chưa có sự đồng ý liên hệ.' }, 400);

  if (env.DMX_RATE_LIMITER) {
    try {
      const key = phone + ':' + (request.headers.get('CF-Connecting-IP') || 'unknown');
      const decision = await env.DMX_RATE_LIMITER.limit({ key });
      if (!decision.success) return json({ ok: false, error: 'Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau.' }, 429);
    } catch {
      return json({ ok: false, error: 'Không thể kiểm tra giới hạn gửi yêu cầu.' }, 503);
    }
  }
  if (!env.GOOGLE_SCRIPT_URL) {
    return json({ ok: false, error: 'Backend chưa được cấu hình. Vui lòng thử lại sau.' }, 503);
  }

  const specs = {};
  if (data.specs && typeof data.specs === 'object' && !Array.isArray(data.specs)) {
    for (const [key, value] of Object.entries(data.specs).slice(0, 20)) {
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        specs[text(key, 40)] = text(value, 100);
      }
    }
  }
  const clean = {
    category: text(data.category, 40),
    category_label: text(data.category_label, 80),
    specs,
    budget: text(data.budget, 40),
    purpose: text(data.purpose, 80),
    purchase_time: text(data.purchase_time, 50),
    brand: text(data.brand, 50),
    priorities: Array.isArray(data.priorities) ? data.priorities.slice(0, 10).map(x => text(x, 50)) : [],
    note: text(data.note, 500),
    name: text(data.name, 80),
    phone,
    province: text(data.province, 80),
    province_code: text(data.province_code, 8),
    ward: text(data.ward, 100),
    ward_code: text(data.ward_code, 8),
    hamlet: '',
    address: text(data.address, 200),
    consent: true,
    source: text(data.source, 500),
    utm: data.utm && typeof data.utm === 'object' && !Array.isArray(data.utm) ? data.utm : {},
    created_at: new Date().toISOString()
  };

  try {
    const upstream = await fetch(env.GOOGLE_SCRIPT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(clean),
      signal: AbortSignal.timeout(10000)
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok || !result.ok) {
      return json({ ok: false, error: result.error || 'Không lưu được yêu cầu.' }, 502);
    }
    return json({ ok: true, reference: result.reference || 'Đã tiếp nhận' });
  } catch {
    return json({ ok: false, error: 'Không kết nối được hệ thống tiếp nhận. Vui lòng thử lại.' }, 502);
  }
}
