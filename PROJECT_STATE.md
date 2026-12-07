# gst-invoice-india: project state

Open-source extract of the FinNiki invoicing GST maths (finniki-website/server/gst.mjs + qr.mjs), for npm and the Claude for Open Source application.

## Done (2026-12-07)
- index.mjs: splitTax/addTax (any rate), validateGstin, financialYear, invoiceNumber (16-char GST limit), formatMoney, amountInWords, GST_STATES, upiLink
- qr.mjs: Buffer swapped for TextEncoder so it runs in browsers
- test.mjs: 7 tests, all pass (`npm test`)
- README, MIT LICENSE, package.json

## Done (2026-12-07, v0.2.0)
- einvoice.mjs: eInvoice() builds IRP schema 1.1 JSON (B2B, SEZWP/WOP, EXPWP/WOP; INV/CRN/DBN) with portal validations; 3 tests
- index.d.ts: types for every export; types-check.ts compiled with tsc 5.9.3 --strict in CI (Node 22 job)
- Field rules taken from NIC sandbox v1.03 page, ClearTax and Sandbox.co.in docs (they disagree in places; see README "Not covered")

## Decisions
- Left out FinNiki-only helpers (chargesGst, entityReady, supplierOf, isIndia, withGst) and the DB-bound invoices.mjs.
- Rate is a parameter (FinNiki hard-codes 18%); `rate 0` covers exempt, unregistered and LUT exports.
- IRN hash not computed: the IRP generates it and no source gives the exact formula.
- Not covered in e-invoice: cess, invoice-level discount/other charges/round-off, dispatch/ship-to, e-commerce GSTIN, DEXP and RCM supply types.

## Next
- Owner approves: public GitHub repo + `npm publish` (owner logs in to npm).
- FinNiki keeps its own copy for now; switch it to the package later if wanted.
