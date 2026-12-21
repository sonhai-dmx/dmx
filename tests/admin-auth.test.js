import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet } from '../functions/api/admin/leads.js';
import { onRequestPost } from '../functions/api/admin/update.js';

test('admin lead endpoint rejects requests without a Cloudflare Access JWT', async () => {
  const response = await onRequestGet({
    request: new Request('https://preview.example.com/api/admin/leads'),
    env: { CF_ACCESS_TEAM_DOMAIN: 'example.cloudflareaccess.com', CF_ACCESS_AUD: 'aud', DMX_ADMIN_EMAILS: 'owner@example.com' }
  });
  assert.equal(response.status, 401);
  assert.equal((await response.json()).ok, false);
});

test('admin update endpoint rejects requests without a Cloudflare Access JWT', async () => {
  const response = await onRequestPost({
    request: new Request('https://preview.example.com/api/admin/update', { method: 'POST', body: JSON.stringify({ reference: 'DMX-1' }) }),
    env: { CF_ACCESS_TEAM_DOMAIN: 'example.cloudflareaccess.com', CF_ACCESS_AUD: 'aud', DMX_ADMIN_EMAILS: 'owner@example.com' }
  });
  assert.equal(response.status, 401);
});
