import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/lead.js';

const valid = {
  category: 'tv', category_label: 'Ti vi', name: 'Nguyen Van A',
  phone: '0912345678', province: 'Hà Nội', consent: true,
  specs: { size: '55 inch' }
};
const req = body => new Request('https://example.pages.dev/api/lead', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body)
});

test('rejects malformed JSON', async () => {
  const r = await onRequestPost({
    request: new Request('https://x', { method: 'POST', body: '{' }), env: {}
  });
  assert.equal(r.status, 400);
});

test('rejects missing required fields', async () => {
  const r = await onRequestPost({ request: req({ name: 'A' }), env: {} });
  assert.equal(r.status, 400);
});

test('requires province/city', async () => {
  const { province, ...body } = valid;
  const r = await onRequestPost({ request: req(body), env: {} });
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /province/);
});

test('rejects invalid Vietnamese phone', async () => {
  const r = await onRequestPost({ request: req({ ...valid, phone: '123' }), env: {} });
  assert.equal(r.status, 400);
});

test('rejects without consent', async () => {
  const r = await onRequestPost({ request: req({ ...valid, consent: false }), env: {} });
  assert.equal(r.status, 400);
});

test('ward and detailed address are optional', async () => {
  const old = globalThis.fetch;
  let forwarded;
  globalThis.fetch = async (_url, options) => {
    forwarded = JSON.parse(options.body);
    return new Response(JSON.stringify({ ok: true, reference: 'DMX-OPTIONAL-001' }), {
      status: 200, headers: { 'content-type': 'application/json' }
    });
  };
  try {
    const r = await onRequestPost({
      request: req(valid),
      env: { GOOGLE_SCRIPT_URL: 'https://script.google.com/macros/s/test/exec' }
    });
    assert.equal(r.status, 200);
    assert.equal(forwarded.ward, '');
    assert.equal(forwarded.address, '');
    assert.equal(forwarded.province, 'Hà Nội');
  } finally {
    globalThis.fetch = old;
  }
});

test('legacy leads with ward and address remain accepted', async () => {
  const old = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ ok: true, reference: 'DMX-LEGACY-001' }), {
    status: 200, headers: { 'content-type': 'application/json' }
  });
  try {
    const r = await onRequestPost({
      request: req({ ...valid, ward: 'Phường Minh Khai', address: 'Số 1 phố Test' }),
      env: { GOOGLE_SCRIPT_URL: 'https://script.google.com/macros/s/test/exec' }
    });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).reference, 'DMX-LEGACY-001');
  } finally {
    globalThis.fetch = old;
  }
});

test('rejects when backend is not configured', async () => {
  const r = await onRequestPost({ request: req(valid), env: {} });
  assert.equal(r.status, 503);
});

test('honeypot is silently ignored', async () => {
  const r = await onRequestPost({ request: req({ ...valid, website: 'bot' }), env: {} });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).ok, true);
});

test('passes validated lead to Apps Script and returns reference', async () => {
  const old = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ ok: true, reference: 'DMX-TEST-001' }), {
    status: 200, headers: { 'content-type': 'application/json' }
  });
  try {
    const r = await onRequestPost({
      request: req({ ...valid, ward: 'Phường Minh Khai', address: 'Số 1 phố Test' }),
      env: { GOOGLE_SCRIPT_URL: 'https://script.google.com/macros/s/test/exec' }
    });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).reference, 'DMX-TEST-001');
  } finally {
    globalThis.fetch = old;
  }
});

test('rejects unknown product categories', async () => {
  const r = await onRequestPost({ request: req({ ...valid, category: 'script' }), env: {} });
  assert.equal(r.status, 400);
});

test('rejects oversized payloads', async () => {
  const r = await onRequestPost({
    request: new Request('https://x/api/lead', { method: 'POST', body: JSON.stringify({ ...valid, note: 'x'.repeat(17000) }) }),
    env: {}
  });
  assert.equal(r.status, 413);
});

test('does not report success when Apps Script rejects the lead', async () => {
  const old = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ ok: false, error: 'sheet unavailable' }), {
    status: 200, headers: { 'content-type': 'application/json' }
  });
  try {
    const r = await onRequestPost({ request: req(valid), env: { GOOGLE_SCRIPT_URL: 'https://script.google.com/macros/s/test/exec' } });
    assert.equal(r.status, 502);
    assert.equal((await r.json()).ok, false);
  } finally { globalThis.fetch = old; }
});
