import { splitTax, eInvoice, amountInWords, type EInvoiceJson, type TaxSplit } from 'gst-invoice-india';
const t: TaxSplit = splitTax(1000000, 18, '27', null);
const j: EInvoiceJson = eInvoice({ number: 'A1', date: Date.now(), seller: { gstin: 'x', legalName: 'Acme', address1: 'a', city: 'Pune', pin: 411001, state: '27' },
  buyer: { legalName: 'Client', address1: 'b', city: 'Austin' }, items: [{ hsn: '998311', service: true, unitPrice: 100, rate: 18 }], supplyType: 'EXPWOP' });
const n: number = j.ValDtls.TotInvVal + t.igst;
amountInWords(n, 'USD');
// @ts-expect-error unknown currency is a type error
amountInWords(1, 'JPY');
// @ts-expect-error supplyType is checked
eInvoice({ number: 'A1', date: 0, seller: { gstin: 'x', legalName: 'Acme', address1: 'a', city: 'Pune', pin: 411001, state: '27' }, buyer: { legalName: 'C', address1: 'b', city: 'Pune' }, items: [], supplyType: 'B2C' });
