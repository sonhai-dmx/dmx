export async function requireOwner(request, env) {
  const token = request.headers.get('CF-Access-Jwt-Assertion');
  if (!token || !env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD || !env.DMX_ADMIN_EMAILS) {
    throw new Error('UNAUTHORIZED');
  }
  const domain = String(env.CF_ACCESS_TEAM_DOMAIN).replace(/^https?:\/\//, '').replace(/\/$/, '');
  const issuer = 'https://' + domain;
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('UNAUTHORIZED');
  const decode = value => JSON.parse(new TextDecoder().decode(Uint8Array.from(
    atob(value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=')),
    c => c.charCodeAt(0)
  )));
  let header, claims;
  try { header = decode(parts[0]); claims = decode(parts[1]); } catch { throw new Error('UNAUTHORIZED'); }
  const now = Math.floor(Date.now() / 1000);
  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (header.alg !== 'RS256' || claims.iss !== issuer || !audiences.includes(env.CF_ACCESS_AUD) ||
      !claims.exp || claims.exp <= now || (claims.nbf && claims.nbf > now)) throw new Error('UNAUTHORIZED');
  const allowed = env.DMX_ADMIN_EMAILS.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!allowed.includes(String(claims.email || '').toLowerCase())) throw new Error('FORBIDDEN');
  const response = await fetch(issuer + '/cdn-cgi/access/certs', { cf: { cacheTtl: 300, cacheEverything: true } });
  if (!response.ok) throw new Error('AUTH_UNAVAILABLE');
  const keys = await response.json();
  const jwk = (keys.keys || []).find(key => key.kid === header.kid);
  if (!jwk) throw new Error('UNAUTHORIZED');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const signature = Uint8Array.from(atob(parts[2].replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(parts[2].length / 4) * 4, '=')), c => c.charCodeAt(0));
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!valid) throw new Error('UNAUTHORIZED');
  return claims;
}
export function authError(error) {
  const status = error.message === 'FORBIDDEN' ? 403 : error.message === 'AUTH_UNAVAILABLE' ? 503 : 401;
  return new Response(JSON.stringify({ ok: false, error: status === 403 ? 'Bạn không có quyền truy cập.' : 'Cần đăng nhập để tiếp tục.' }), {
    status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}
