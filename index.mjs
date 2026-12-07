// Indian GST invoice maths. Every amount is an integer in the smallest unit (paise), so totals never drift by a paisa.
export { qrMatrix, qrSvg } from './qr.mjs';
export { eInvoice } from './einvoice.mjs';

const split = (taxable, tax, rate, supplierState, clientState) => {
  // Same state: half CGST, half SGST (the odd paisa goes to SGST). Other state or outside India (clientState null): IGST.
  if (clientState && clientState === supplierState) { const cgst = Math.floor(tax / 2); return { taxable, cgst, sgst: tax - cgst, igst: 0, rate, total: taxable + tax }; }
  return { taxable, cgst: 0, sgst: 0, igst: tax, rate, total: taxable + tax };
};
const checkRate = rate => { if (!(rate >= 0 && rate <= 100)) throw new RangeError(`GST rate must be 0-100, got ${rate}`); };

// A price that already includes GST, split into taxable value and tax. rate 0 = exempt, unregistered or export under LUT.
export function splitTax(amount, rate, supplierState, clientState) {
  checkRate(rate);
  const taxable = Math.round(amount * 100 / (100 + rate));
  return split(taxable, amount - taxable, rate, supplierState, clientState);
}

// A price before GST, with GST added on top.
export function addTax(taxable, rate, supplierState, clientState) {
  checkRate(rate);
  return split(taxable, Math.round(taxable * rate / 100), rate, supplierState, clientState);
}

// GSTIN shape plus its last character, a check digit over the first 14 (base 36, weights 1 and 2 alternating).
const B36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export function validateGstin(g) {
  if (typeof g !== 'string' || !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i++) { const p = B36.indexOf(g[i]) * (i % 2 ? 2 : 1); sum += Math.floor(p / 36) + p % 36; }
  return B36[(36 - sum % 36) % 36] === g[14];
}

// Indian financial year (April-March, India time) for a timestamp: 2026-10-23 -> '2026-27'.
export function financialYear(ms = Date.now()) {
  const d = new Date(ms + 5.5 * 3600000);
  const y = d.getUTCMonth() >= 3 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
}

// 'INV', '2026-27', 7 -> 'INV/2026-27/0007'. GST rules cap invoice numbers at 16 characters.
export function invoiceNumber(prefix, fy, seq) {
  const n = `${prefix}/${fy}/${String(seq).padStart(4, '0')}`;
  if (n.length > 16) throw new RangeError(`Invoice number "${n}" is over the 16-character GST limit`);
  return n;
}

// [one, many, one hundredth, many hundredths]
export const CURRENCIES = {
  INR: ['Rupee', 'Rupees', 'Paisa', 'Paise'], USD: ['US Dollar', 'US Dollars', 'Cent', 'Cents'], GBP: ['Pound Sterling', 'Pounds Sterling', 'Penny', 'Pence'],
  EUR: ['Euro', 'Euros', 'Cent', 'Cents'], AED: ['UAE Dirham', 'UAE Dirhams', 'Fils', 'Fils'], SGD: ['Singapore Dollar', 'Singapore Dollars', 'Cent', 'Cents'],
  CAD: ['Canadian Dollar', 'Canadian Dollars', 'Cent', 'Cents'], AUD: ['Australian Dollar', 'Australian Dollars', 'Cent', 'Cents'],
};

// 1000000 -> '₹10,000.00' (Indian digit grouping for rupees).
export const formatMoney = (minor, cur = 'INR') => cur === 'INR'
  ? '₹' + (minor / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  : new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }).format(minor / 100);

// Amount in words: Indian style (lakh, crore) for rupees, international (million) for the rest.
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const small = n => [n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' : '', n % 100 < 20 ? ONES[n % 100] : TENS[Math.floor(n % 100 / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '')].filter(Boolean).join(' ');
function words(n, indian) {
  if (!n) return 'Zero';
  const parts = [];
  for (const [v, name] of indian ? [[1e7, 'Crore'], [1e5, 'Lakh'], [1e3, 'Thousand']] : [[1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']])
    if (n >= v) { parts.push(words(Math.floor(n / v), indian) + ' ' + name); n %= v; }
  if (n) parts.push(small(n));
  return parts.join(' ');
}
export function amountInWords(minor, cur = 'INR') {
  if (!CURRENCIES[cur]) throw new RangeError(`No words for currency ${cur}`);
  const [one, many, sub1, subs] = CURRENCIES[cur], whole = Math.floor(minor / 100), frac = minor % 100;
  return `${words(whole, cur === 'INR')} ${whole === 1 ? one : many}${frac ? ` and ${words(frac)} ${frac === 1 ? sub1 : subs}` : ''}`;
}

// GST state codes (the first two digits of a GSTIN), for place of supply.
export const GST_STATES = {
  '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi',
  '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur',
  '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh',
  '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '29': 'Karnataka', '30': 'Goa',
  '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands', '36': 'Telangana',
  '37': 'Andhra Pradesh', '38': 'Ladakh', '97': 'Other Territory',
};

// UPI payment link (upi://pay?...) any UPI app opens; put it in qrSvg() to print a scan-to-pay code on the invoice.
export function upiLink({ vpa, name, amount, note, ref }) {
  if (!/^[\w.-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/.test(vpa || '')) throw new TypeError(`Not a UPI ID: ${vpa}`);
  const q = [['pa', vpa], ['pn', name], ['am', amount != null ? (amount / 100).toFixed(2) : null], ['cu', 'INR'], ['tn', note], ['tr', ref]];
  return 'upi://pay?' + q.filter(([, v]) => v != null && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
}
