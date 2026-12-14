import { requireOwner, authError } from '../../_lib/access.js';
export async function onRequestPost({ request, env }) {
  try { await requireOwner(request, env); } catch (error) { return authError(error); }
  if (!env.GOOGLE_SCRIPT_URL || !env.DMX_ADMIN_API_SECRET) {
    return new Response(JSON.stringify({ ok: false, error: 'Chưa cấu hình API quản trị.' }), { status: 503, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
  let data;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 4096) return new Response(JSON.stringify({ ok: false, error: 'Dữ liệu quá lớn.' }), { status: 413 });
    data = JSON.parse(raw);
  } catch { return new Response(JSON.stringify({ ok: false, error: 'Dữ liệu không hợp lệ.' }), { status: 400 }); }
  try {
    const upstream = await fetch(env.GOOGLE_SCRIPT_URL, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'admin_update', secret: env.DMX_ADMIN_API_SECRET,
        reference: String(data.reference || '').slice(0, 80),
        status: String(data.status || '').slice(0, 40),
        follow_up: String(data.follow_up || '').slice(0, 10),
        internal_note: String(data.internal_note || '').slice(0, 1000)
      }),
      signal: AbortSignal.timeout(12000)
    });
    const result = await upstream.json();
    if (!upstream.ok || !result.ok) return new Response(JSON.stringify({ ok: false, error: result.error || 'Không lưu được thay đổi.' }), { status: 400, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Không thể cập nhật khách hàng.' }), { status: 502, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
}
