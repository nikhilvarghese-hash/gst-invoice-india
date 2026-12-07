import test from 'node:test';
import assert from 'node:assert/strict';
import { eInvoice, splitTax, addTax, validateGstin, financialYear, invoiceNumber, formatMoney, amountInWords, upiLink, qrSvg, qrMatrix, GST_STATES } from './index.mjs';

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

const seller = { gstin: '27AAPFU0939F1ZV', legalName: 'Acme Services LLP', address1: '12 MG Road', city: 'Pune', pin: 411001, state: '27' };
const buyerMH = { gstin: '27AAPFU0939F1ZV', legalName: 'Buyer Pvt Ltd', address1: '1 FC Road', city: 'Pune', pin: 411004, state: '27' };
const day = Date.UTC(2026, 11, 6, 20); // 7 Dec 2026, 01:30 IST

test('e-invoice: same-state B2B service and goods lines', () => {
  const j = eInvoice({ number: 'INV/2026-27/0007', date: day, seller, buyer: buyerMH, items: [
    { description: 'Consulting', hsn: '998311', service: true, unitPrice: 1000000, rate: 18 },
    { description: 'Printed guide', hsn: '4901', qty: 3, unit: 'nos', unitPrice: 33333, discount: 999, rate: 5 },
  ] });
  assert.deepEqual(j.TranDtls, { TaxSch: 'GST', SupTyp: 'B2B', RegRev: 'N' });
  assert.deepEqual(j.DocDtls, { Typ: 'INV', No: 'INV/2026-27/0007', Dt: '07/12/2026' });
  assert.equal(j.BuyerDtls.Pos, '27');
  assert.deepEqual(j.ItemList[0], { SlNo: '1', PrdDesc: 'Consulting', IsServc: 'Y', HsnCd: '998311', UnitPrice: 10000, TotAmt: 10000, AssAmt: 10000, GstRt: 18, IgstAmt: 0, CgstAmt: 900, SgstAmt: 900, TotItemVal: 11800 });
  const g = j.ItemList[1];
  assert.deepEqual([g.Qty, g.Unit, g.TotAmt, g.Discount, g.AssAmt, g.CgstAmt, g.SgstAmt, g.TotItemVal], [3, 'NOS', 999.99, 9.99, 990, 24.75, 24.75, 1039.5]);
  for (const it of j.ItemList) assert.equal(Math.round((it.AssAmt + it.CgstAmt + it.SgstAmt + it.IgstAmt) * 100), Math.round(it.TotItemVal * 100));
  assert.deepEqual(j.ValDtls, { AssVal: 10990, CgstVal: 924.75, SgstVal: 924.75, IgstVal: 0, TotInvVal: 12839.5 });
});
test('e-invoice: other state is IGST; export without payment defaults URP/96/999999 and charges nothing', () => {
  const inter = eInvoice({ number: 'A1', date: day, seller, buyer: { ...buyerMH, gstin: '29AAPFU0939F1ZR', state: '29' }, items: [{ hsn: '998311', service: true, unitPrice: 100000, rate: 18 }] });
  assert.deepEqual([inter.ValDtls.IgstVal, inter.ValDtls.CgstVal, inter.BuyerDtls.Pos], [180, 0, '29']);
  const exp = eInvoice({ supplyType: 'EXPWOP', number: 'EXP-1', date: day, seller,
    buyer: { legalName: 'Client Inc', address1: '1 Main St', city: 'Austin' }, items: [{ hsn: '998311', service: true, unitPrice: 500000, rate: 18 }] });
  assert.deepEqual([exp.BuyerDtls.Gstin, exp.BuyerDtls.Stcd, exp.BuyerDtls.Pin, exp.BuyerDtls.Pos], ['URP', '96', 999999, '96']);
  assert.deepEqual([exp.ItemList[0].GstRt, exp.ItemList[0].IgstAmt, exp.ValDtls.TotInvVal], [18, 0, 5000]);
  const sez = eInvoice({ supplyType: 'SEZWP', number: 'S1', date: day, seller, buyer: buyerMH, items: [{ hsn: '998311', service: true, unitPrice: 100000, rate: 18 }] });
  assert.equal(sez.ValDtls.IgstVal, 180); // SEZ is inter-state even in the same state
});
test('e-invoice: refuses what the IRP would reject', () => {
  const ok = { number: 'A1', date: day, seller, buyer: buyerMH, items: [{ hsn: '998311', service: true, unitPrice: 100, rate: 18 }] };
  const bad = (patch, re) => assert.throws(() => eInvoice({ ...ok, ...patch }), re);
  bad({ number: '0001' }, /number/);
  bad({ number: 'INV/2026-27/00001' }, /number/);
  bad({ seller: { ...seller, gstin: '27AAPFU0939F1ZX' } }, /seller.gstin/);
  bad({ buyer: { ...buyerMH, gstin: 'URP' } }, /buyer.gstin/); // URP only for exports
  bad({ buyer: { ...buyerMH, pin: 4110 } }, /pin/);
  bad({ seller: { ...seller, legalName: 'Say "hi"' } }, /legalName/);
  bad({ items: [{ hsn: '99831', service: true, unitPrice: 100, rate: 18 }] }, /hsn/);
  bad({ items: [{ hsn: '4901', unitPrice: 100, rate: 5 }] }, /unit/);
  bad({ items: [{ hsn: '4901', service: true, unitPrice: 1.5, rate: 5 }] }, /paise/);
  bad({ items: [] }, /items/);
  bad({ supplyType: 'EXPWP', reverseCharge: true }, /reverse charge/);
  bad({ type: 'BILL' }, /type/);
});
