import test from 'node:test';
import assert from 'node:assert/strict';
import { feeMath, referenceFee } from '../logic.js';

test('서울시 주택 임대차 참고 요율 구간', () => {
  assert.deepEqual(referenceFee('house', 49999999).rate, 0.5);
  assert.deepEqual(referenceFee('house', 50000000).rate, 0.4);
  assert.deepEqual(referenceFee('house', 100000000).rate, 0.3);
  assert.deepEqual(referenceFee('house', 600000000).rate, 0.4);
  assert.deepEqual(referenceFee('house', 1200000000).rate, 0.5);
  assert.deepEqual(referenceFee('house', 1500000000).rate, 0.6);
});

test('월세 환산 거래금액은 5천만 원 미만이면 월세×70', () => {
  const result = feeMath({propertyType:'house',transaction:'monthly',deposit:30000000,rent:190000,capRate:0.5,capLimit:200000,mode:'rate',agreedRate:0.5});
  assert.equal(result.basis, 43300000);
  assert.match(result.conversion, /월세 × 70/);
  assert.equal(result.ref.limit, 200000);
  assert.equal(result.capAmount, 200000);
  assert.equal(result.agreed, 216500);
  assert.equal(result.vat, 21650);
  assert.equal(result.total, 238150);
  assert.equal(result.above, true);
});

test('월세 환산 거래금액이 5천만 원 이상이면 월세×100', () => {
  const result = feeMath({propertyType:'house',transaction:'monthly',deposit:10000000,rent:600000,capRate:0.3,capLimit:0,mode:'rate',agreedRate:0.3});
  assert.equal(result.basis, 70000000);
  assert.match(result.conversion, /월세 × 100/);
  assert.equal(result.ref.rate, 0.4);
  assert.equal(result.capAmount, 210000);
});

test('전세는 월세를 포함하지 않고 협의 금액도 VAT 가정을 별도로 계산', () => {
  const result = feeMath({propertyType:'house',transaction:'jeonse',deposit:300000000,rent:999999,capRate:0.3,capLimit:0,mode:'amount',agreedAmount:700000});
  assert.equal(result.basis, 300000000);
  assert.equal(result.agreed, 700000);
  assert.equal(result.vat, 70000);
  assert.equal(result.total, 770000);
});

test('오피스텔·비주택 참고 요율 구분', () => {
  assert.equal(referenceFee('officetel', 90000000).rate, 0.4);
  assert.equal(referenceFee('officetel-other', 90000000).rate, 0.9);
  assert.equal(referenceFee('other', 90000000).rate, 0.9);
});
