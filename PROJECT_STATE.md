# gst-invoice-india: project state

Open-source extract of the FinNiki invoicing GST maths (finniki-website/server/gst.mjs + qr.mjs), for npm and the Claude for Open Source application.

## Done (2026-12-07)
- index.mjs: splitTax/addTax (any rate), validateGstin, financialYear, invoiceNumber (16-char GST limit), formatMoney, amountInWords, GST_STATES, upiLink
- qr.mjs: Buffer swapped for TextEncoder so it runs in browsers
- test.mjs: 7 tests, all pass (`npm test`)
- README, MIT LICENSE, package.json

## Decisions
- Left out FinNiki-only helpers (chargesGst, entityReady, supplierOf, isIndia, withGst) and the DB-bound invoices.mjs.
- Rate is a parameter (FinNiki hard-codes 18%); `rate 0` covers exempt, unregistered and LUT exports.
- No TypeScript types yet; invite them as a first contribution.

## Next
- Owner approves: public GitHub repo + `npm publish` (owner logs in to npm).
- FinNiki keeps its own copy for now; switch it to the package later if wanted.
