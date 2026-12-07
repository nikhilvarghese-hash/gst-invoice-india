// GST e-invoice JSON (schema 1.1) for the Invoice Registration Portal. The IRP signs it and returns the IRN and QR.
// Input amounts are integer paise, like the rest of this package; the JSON gets rupees, as the schema wants.
// shortcut: no cess, invoice-level discount/other charges, round-off, dispatch/ship-to or e-commerce fields; add them when someone needs them.
import { addTax, validateGstin, GST_STATES } from './index.mjs';

const SUPPLY = ['B2B', 'SEZWP', 'SEZWOP', 'EXPWP', 'EXPWOP'];
const rs = paise => Math.round(paise) / 100;

function check(ok, msg) { if (!ok) throw new TypeError(`e-invoice: ${msg}`); }
function text(v, name, min, max) { // the schema refuses " and \ in free text
  check(typeof v === 'string' && v.length >= min && v.length <= max && !/["\\]/.test(v), `${name} must be ${min}-${max} characters without " or \\`);
  return v;
}
function party(p, who, exporting) {
  const gstin = p.gstin ?? (exporting ? 'URP' : undefined), state = String(p.state ?? (exporting ? '96' : ''));
  check(gstin === 'URP' ? exporting : validateGstin(gstin), `${who}.gstin is not a valid GSTIN${exporting ? ' (use "URP" for a buyer outside India)' : ''}`);
  check(GST_STATES[state] || (exporting && state === '96'), `${who}.state "${state}" is not a GST state code`);
  const pin = p.pin ?? (exporting ? 999999 : undefined);
  check(Number.isInteger(pin) && pin >= 100000 && pin <= 999999, `${who}.pin must be a 6-digit number`);
  return { Gstin: gstin, LglNm: text(p.legalName, `${who}.legalName`, 3, 100), ...(p.tradeName && { TrdNm: text(p.tradeName, `${who}.tradeName`, 3, 100) }),
    Addr1: text(p.address1, `${who}.address1`, 1, 100), ...(p.address2 && { Addr2: text(p.address2, `${who}.address2`, 3, 100) }),
    Loc: text(p.city, `${who}.city`, 3, 50), Pin: pin, Stcd: state };
}

// Date as DD/MM/YYYY in India time.
const ddmmyyyy = ms => { const d = new Date(+ms + 5.5 * 3600000); return [d.getUTCDate(), d.getUTCMonth() + 1].map(n => String(n).padStart(2, '0')).join('/') + '/' + d.getUTCFullYear(); };

export function eInvoice({ type = 'INV', supplyType = 'B2B', reverseCharge = false, number, date, seller, buyer, items }) {
  check(['INV', 'CRN', 'DBN'].includes(type), 'type must be INV, CRN or DBN');
  check(SUPPLY.includes(supplyType), `supplyType must be one of ${SUPPLY.join(', ')}`);
  check(typeof number === 'string' && /^[a-zA-Z1-9][a-zA-Z0-9/-]{0,15}$/.test(number), 'number must be 1-16 letters, digits, / or -, not starting with 0, / or -');
  check(date != null && !isNaN(new Date(date)), 'date is required');
  check(Array.isArray(items) && items.length >= 1 && items.length <= 1000, 'items must have 1-1000 lines');
  const exporting = supplyType.startsWith('EXP'), sez = supplyType.startsWith('SEZ'), withoutTax = supplyType.endsWith('WOP');
  check(!reverseCharge || !exporting, 'reverse charge applies only to B2B and SEZ supplies');
  const SellerDtls = party(seller, 'seller', false), BuyerDtls = party(buyer, 'buyer', exporting);
  const pos = String(buyer.placeOfSupply ?? (exporting ? '96' : BuyerDtls.Stcd));
  check(GST_STATES[pos] || pos === '96', `buyer.placeOfSupply "${pos}" is not a GST state code`);
  BuyerDtls.Pos = pos;
  // Exports and SEZ supplies are always inter-state (IGST); otherwise seller state vs place of supply decides.
  const clientState = exporting || sez ? null : pos;

  const ItemList = items.map((it, i) => {
    const line = `items[${i}]`, service = !!it.service, qty = it.qty ?? 1;
    check(/^(?!0+$)(\d{4}|\d{6}|\d{8})$/.test(String(it.hsn)), `${line}.hsn must be a 4, 6 or 8 digit HSN/SAC code`);
    check(Number.isInteger(it.unitPrice) && it.unitPrice >= 0, `${line}.unitPrice must be whole paise`);
    check(qty > 0, `${line}.qty must be above 0`);
    check(service || (it.qty != null && /^[A-Za-z]{3,8}$/.test(it.unit || '')), `${line}.qty and unit (UQC like NOS, KGS) are required for goods`);
    const gross = Math.round(it.unitPrice * qty), discount = it.discount ?? 0;
    check(Number.isInteger(discount) && discount >= 0 && discount <= gross, `${line}.discount must be whole paise, no more than the line amount`);
    check(typeof it.rate === 'number' && it.rate >= 0 && it.rate <= 100, `${line}.rate must be a GST percentage`);
    const t = addTax(gross - discount, withoutTax ? 0 : it.rate, SellerDtls.Stcd, clientState);
    return { SlNo: String(i + 1), ...(it.description && { PrdDesc: text(it.description, `${line}.description`, 3, 300) }), IsServc: service ? 'Y' : 'N',
      HsnCd: String(it.hsn), ...(it.qty != null && { Qty: qty }), ...(it.unit && { Unit: it.unit.toUpperCase() }),
      UnitPrice: rs(it.unitPrice), TotAmt: rs(gross), ...(discount && { Discount: rs(discount) }), AssAmt: rs(t.taxable), GstRt: it.rate,
      IgstAmt: rs(t.igst), CgstAmt: rs(t.cgst), SgstAmt: rs(t.sgst), TotItemVal: rs(t.total), _p: t };
  });
  const sum = k => ItemList.reduce((s, it) => s + it._p[k], 0);
  const ValDtls = { AssVal: rs(sum('taxable')), CgstVal: rs(sum('cgst')), SgstVal: rs(sum('sgst')), IgstVal: rs(sum('igst')), TotInvVal: rs(sum('total')) };
  ItemList.forEach(it => delete it._p);

  return { Version: '1.1', TranDtls: { TaxSch: 'GST', SupTyp: supplyType, RegRev: reverseCharge ? 'Y' : 'N' },
    DocDtls: { Typ: type, No: number, Dt: ddmmyyyy(date) }, SellerDtls, BuyerDtls, ItemList, ValDtls };
}
