# Readiness (ai-directed-engineering), library scope

A zero-dependency library with no server, users, auth, payments, storage or UI. Most sections do not apply.

| Section | Status |
|---|---|
| 1 Agent context | DONE: PROJECT_STATE.md |
| 2 Product/GTM | N/A: open-source utility; audience is Indian devs building invoicing |
| 3 Legal | DONE: MIT LICENSE; README "Not tax advice" |
| 4 Auth | N/A: library |
| 5 API/payments/webhooks | N/A: pure functions; upiLink validates VPA and URL-encodes all fields |
| 6 Mobile | N/A |
| 7 Security testing | OPEN (low): add CodeQL on the GitHub repo after publish |
| 8 Supply chain | DONE: zero dependencies; `files` limits the published tarball to index.mjs + qr.mjs |
| 9 Edge | N/A |
| 10 CI/CD | OPEN (low): add a GitHub Action running `npm test` on Node 18/20/22 |
| 11-14 | N/A: no runtime service |
| 13 Data lifecycle | N/A: stores nothing |
| 16 DoD | Tests green (7/7); no secrets or customer data in the source (grep checked) |
