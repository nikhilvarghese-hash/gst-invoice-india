import test from 'node:test';
import assert from 'node:assert/strict';
import { splitTax, addTax, validateGstin, financialYear, invoiceNumber, formatMoney, amountInWords, upiLink, qrSvg, qrMatrix, GST_STATES } from './index.mjs';

test('same state splits CGST and SGST, adding back to the price', () => {
  const t = splitTax(1000000, 18, '27', '27');
  assert.equal(t.taxable, 847458);
  assert.equal(t.cgst + t.sgst + t.taxable, 1000000);
  assert.equal(t.igst, 0);
});
test('other state and foreign clients get IGST; rate 0 charges nothing', () => {
  assert.equal(splitTax(1000000, 18, '27', '29').igst, 152542);
  assert.equal(splitTax(1000000, 18, '27', null).igst, 152542);
  assert.deepEqual(splitTax(1000000, 0, '27', null), { taxable: 1000000, cgst: 0, sgst: 0, igst: 0, rate: 0, total: 1000000 });
});
test('other rates, and addTax round-trips through splitTax', () => {
  assert.deepEqual(addTax(10000, 5, '07', '07'), { taxable: 10000, cgst: 250, sgst: 250, igst: 0, rate: 5, total: 10500 });
  assert.equal(addTax(49900, 18, '32', '29').total, 58882);
  for (const rate of [0, 3, 5, 12, 18, 28]) assert.equal(splitTax(addTax(123457, rate, '27', '27').total, rate, '27', '27').taxable, 123457);
  assert.throws(() => splitTax(100, -1), RangeError);
  assert.throws(() => addTax(100, '18%'), RangeError);
});
test('financial year and numbering', () => {
  assert.equal(financialYear(Date.UTC(2026, 9, 23)), '2026-27');
  assert.equal(financialYear(Date.UTC(2027, 2, 31, 12)), '2026-27');
  assert.equal(financialYear(Date.UTC(2027, 2, 31, 19)), '2027-28'); // 1 April 00:30 IST
  assert.equal(invoiceNumber('FN', '2026-27', 7), 'FN/2026-27/0007');
  assert.throws(() => invoiceNumber('ACMEINV', '2026-27', 1), RangeError);
});
test('GSTIN check digit', () => {
  assert.equal(validateGstin('27AAPFU0939F1ZV'), true);
  assert.equal(validateGstin('27AAPFU0939F1ZX'), false);
  assert.equal(validateGstin('27AAPFU0939F1Z'), false);
  assert.equal(validateGstin(null), false);
  assert.equal(GST_STATES['27'], 'Maharashtra');
});
test('money and words', () => {
  assert.equal(formatMoney(1000000), '₹10,000.00');
  assert.equal(formatMoney(1234567, 'USD'), '$12,345.67');
  assert.equal(amountInWords(59000000), 'Five Lakh Ninety Thousand Rupees');
  assert.equal(amountInWords(100), 'One Rupee');
  assert.equal(amountInWords(12345678901), 'Twelve Crore Thirty Four Lakh Fifty Six Thousand Seven Hundred Eighty Nine Rupees and One Paisa');
  assert.equal(amountInWords(150000050, 'USD'), 'One Million Five Hundred Thousand US Dollars and Fifty Cents');
  assert.throws(() => amountInWords(100, 'XYZ'), RangeError);
});
test('UPI link and QR', () => {
  const u = upiLink({ vpa: 'shop@okhdfc', name: 'Acme & Co', amount: 118000, note: 'INV/2026-27/0001' });
  assert.equal(u, 'upi://pay?pa=shop%40okhdfc&pn=Acme%20%26%20Co&am=1180.00&cu=INR&tn=INV%2F2026-27%2F0001');
  assert.throws(() => upiLink({ vpa: 'not-an-id' }), TypeError);
  assert.equal(qrMatrix('hello').length, 21); // version 1
  assert.match(qrSvg(u), /^<svg [^>]*role="img"/);
  assert.throws(() => qrMatrix('x'.repeat(300)));
});
