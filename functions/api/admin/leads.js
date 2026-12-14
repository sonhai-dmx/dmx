import { requireOwner, authError } from '../../_lib/access.js';
export async function onRequestGet({ request, env }) {
  try { await requireOwner(request, env); } catch (error) { return authError(error); }
  if (!env.GOOGLE_SCRIPT_URL || !env.DMX_ADMIN_API_SECRET) {
    return new Response(JSON.stringify({ ok: false, error: 'Chưa cấu hình API quản trị.' }), { status: 503, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
  try {
    const upstream = await fetch(env.GOOGLE_SCRIPT_URL, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'admin_list', secret: env.DMX_ADMIN_API_SECRET }),
      signal: AbortSignal.timeout(12000)
    });
    const result = await upstream.json();
    if (!upstream.ok || !result.ok) throw new Error('Không tải được danh sách khách hàng.');
    return new Response(JSON.stringify(result), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Không thể tải dữ liệu khách hàng.' }), { status: 502, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
}
