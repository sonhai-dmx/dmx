import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const directory = JSON.parse(readFileSync(new URL('../vietnam-admin-units.json', import.meta.url), 'utf8'));

test('administrative directory contains 34 provinces and 3,321 communes/wards', () => {
  assert.equal(directory.provinces.length, 34);
  assert.equal(directory.wards.length, 3321);
});

test('every commune/ward maps to a known province code', () => {
  const provinceCodes = new Set(directory.provinces.map(item => item.code));
  assert.ok(directory.wards.every(item => provinceCodes.has(item.provinceCode)));
});

test('commune/ward codes are unique and preserved as strings', () => {
  const codes = directory.wards.map(item => item.code);
  assert.equal(new Set(codes).size, codes.length);
  assert.ok(codes.every(code => typeof code === 'string' && code.length === 5 && /^[0-9]{5}$/.test(code)));
});

test('Hanoi includes current ward names', () => {
  const hanoiCode = directory.provinces.find(item => item.name === 'Hà Nội').code;
  const hanoiWards = directory.wards.filter(item => item.provinceCode === hanoiCode);
  assert.ok(hanoiWards.some(item => item.name === 'Phường Ba Đình'));
  assert.ok(hanoiWards.some(item => item.name === 'Xã Sóc Sơn'));
});
