# gst-invoice-india

The maths behind an Indian GST invoice, in one small file with **zero dependencies**. Works in Node 18+ and the browser.

- Split a price into taxable value plus **CGST + SGST** (same state) or **IGST** (other state or export), at any rate
- Validate a **GSTIN**, including its check digit
- **Financial year** (April-March, India time) and invoice numbers within the 16-character GST limit
- **Amount in words** the Indian way: *Five Lakh Ninety Thousand Rupees*
- **UPI pay links** and a **scan-to-pay QR code** as inline SVG, with no canvas and no image library
- GST state codes for place of supply

It was taken out of a production invoicing system, where it issues real tax invoices.

```sh
npm install gst-invoice-india
```

## Usage

All amounts are integers in **paise** (₹1 = 100), so totals never drift by a paisa.

```js
import { splitTax, addTax, validateGstin, financialYear, invoiceNumber,
         formatMoney, amountInWords, upiLink, qrSvg, GST_STATES } from 'gst-invoice-india';

// ₹10,000 including 18% GST, supplier in Maharashtra (27), client in Maharashtra
splitTax(1000000, 18, '27', '27');
// { taxable: 847458, cgst: 76271, sgst: 76271, igst: 0, rate: 18, total: 1000000 }

// ₹1,000 before GST, client in Karnataka (29): IGST added on top
addTax(100000, 18, '27', '29');
// { taxable: 100000, cgst: 0, sgst: 0, igst: 18000, rate: 18, total: 118000 }

// Client outside India: pass null as the client state (IGST). For export under LUT, use rate 0.
splitTax(1000000, 0, '27', null);

validateGstin('27AAPFU0939F1ZV');               // true
financialYear(Date.now());                      // '2026-27'
invoiceNumber('INV', financialYear(), 7);       // 'INV/2026-27/0007'
formatMoney(59000000);                          // '₹5,90,000.00'
amountInWords(59000000);                        // 'Five Lakh Ninety Thousand Rupees'
amountInWords(150000050, 'USD');                // 'One Million Five Hundred Thousand US Dollars and Fifty Cents'
GST_STATES['29'];                               // 'Karnataka'

// Scan-to-pay on the invoice
const link = upiLink({ vpa: 'shop@okhdfc', name: 'Acme', amount: 118000, note: 'INV/2026-27/0007' });
const svg = qrSvg(link, { px: 144, label: 'Scan to pay with any UPI app' });
```

## API

| Function | Returns |
|---|---|
| `splitTax(amount, rate, supplierState, clientState)` | Splits a GST-inclusive amount into `{ taxable, cgst, sgst, igst, rate, total }` |
| `addTax(taxable, rate, supplierState, clientState)` | Adds GST on top of a pre-tax amount, in the same shape |
| `validateGstin(gstin)` | `true` if the format and check digit are valid. It doesn't check the GST portal |
| `financialYear(ms?)` | `'2026-27'`, using India time |
| `invoiceNumber(prefix, fy, seq)` | `'INV/2026-27/0007'`; throws if longer than 16 characters |
| `formatMoney(minor, currency?)` | `'₹10,000.00'` with Indian grouping for INR |
| `amountInWords(minor, currency?)` | Words, in lakh/crore for INR and million/billion for INR, USD, GBP, EUR, AED, SGD, CAD and AUD |
| `upiLink({ vpa, name?, amount?, note?, ref? })` | A `upi://pay?...` link |
| `qrSvg(text, { px?, label? })` / `qrMatrix(text)` | QR code as an SVG string or a boolean grid (byte mode, level M, up to 213 bytes) |
| `GST_STATES` | `{ '27': 'Maharashtra', ... }` |

State codes are the two-digit GST codes, which are the first two digits of a GSTIN.

Rounding: the taxable value is rounded to the nearest paisa, the tax is whatever remains of the total, and an odd paisa between CGST and SGST goes to SGST. Inclusive and exclusive amounts round-trip exactly.

## Not tax advice

This library does arithmetic. Check rates, place-of-supply rules and invoice requirements for your case with a chartered accountant.

## Contributing

Issues and pull requests are welcome, especially more currencies, e-invoice (IRN) helpers and TypeScript types. Run `npm test` before sending.

## License

MIT
