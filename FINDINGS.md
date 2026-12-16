# FINDINGS.md

What building Imprest taught us about Gno session keys, written for the next person who builds on them. Each finding says how it was checked.

## F1. A phone can sign as a session with nothing but its own key

The JavaScript clients fill `session_addr` with an empty string, so a session-signed transaction has to be built by hand. Imprest's card page does it in `web/lib/card/sign.ts`: it signs the standard sign bytes (chain id, the **session account's own** account number and sequence, fee, messages, memo, as sorted JSON) and sets `session_addr` to the card address in the signature.

Checked offline on 2026-12-14 with `scripts/check-signer`: a transaction built by the browser code was decoded by tm2's own Go types and its signature verified against session account 4217, sequence 3. The same signature with sequence 4 failed, so a replay is refused. Confirmed on Onyx on 2026-12-15: the public card paid Mama Bisi four times from a headless browser on GitHub Actions (proof.md, payments 1 to 4, block 1,877,230 onward).

## F2. The chain refuses an overspend before it charges gas

`sessionSpendTotal` adds the gas fee and the coins every message sends for the signer, and the ante handler refuses the transaction when that total is more than what the session has left, before any fee is taken. So a card cannot burn the owner's gas with doomed payments. (gno v1.8.1, `tm2/pkg/sdk/auth/ante.go` and `spend.go`; see evidence.md E2.)

Confirmed on Onyx on 2026-12-15: the try to spend 1,590,195 ugnot with 562,694 left was refused with `session spend limit would be exceeded`, never reached a block, and the session's `spend_used` did not move (proof.md, break attempt 1). A try refused by the realm itself, by contrast, is charged its fee: `spend_used` rose by 27,501 ugnot after break attempt 2.

## F3. The storage deposit counts against the float, and it was the biggest cost

Fees count against `SpendLimit`, and so does the storage deposit a payment line locks (100 ugnot per byte). On Onyx a 0.05 GNOT payment moved the card's `spend_used` by about 0.6 GNOT: 0.05 to the supplier, 0.0275 of fee, and about 0.5 to 0.56 GNOT of storage deposit. A 3 GNOT daily float therefore carried only four payments.

Measured with gno v1.8.1 filetests (`// Storage:` totals, one book, 1, 11 and 33 lines): the first realm stored each line as a pointer in two AVL trees, 5,606 bytes a line. The realm now keeps lines as plain values in pages of 16 (`ledger.gno`), with a one-entry-per-day index: 1,014 bytes a line at 11 lines, 1,214 at 33 including new pages. That is about 0.1 GNOT held a line instead of 0.56, and 39 percent less gas over 11 lines (4.65M against 7.60M). Onyx keeps the first realm, which is immutable; mainnet gets the paged ledger. The card page budgets the deposit per network and says it next to the amount.

## F3a. Gas for one Pay moves with the book's shape

With the first realm, one Pay used 5,005,866 gas on an empty book and 12,215,940 on its third line, when both trees rotated. A fixed gas wanted of 5M failed the first payment; the card now asks for 25M on Pay, and the fee is charged on gas wanted, not gas used. Simulating before signing would let the card ask for exactly what it needs; that is the next change on the card side.

## F4. A realm cannot fake a session in tests

`runtime.GetSessionInfo()` has no test helper, so the realm's unit tests cover the owner side and every refusal that does not depend on the session. The card side (a card cannot change the book, a card can only pay listed suppliers under their caps) is proved on chain by the break campaign, each attempt with its transaction hash in proof.md.

## F5. One signature can create the card and register it

Adena accepts `/auth.m_create_session` and `/vm.m_call` in the same `DoContract` request. Imprest sends both, so the chain session and the realm's card entry appear together or not at all. The owner page test (`web/tests/pages.spec.ts`) asserts the pair and its fields against a stand-in wallet.

## Open risks

- **Transferable GNOT on mainnet.** Answered on 2026-12-16: `params/bank:p:restricted_denoms` is empty on gnoland-1 at block 2,330,862, so a call that sends ugnot is not refused for the denom. A real card payment on mainnet has not been made yet.
- **Package approval.** Mainnet and Onyx packages wait for GPAS approval before they run. On gnoland-1 the realm was published at block 2,330,777, passed GPAS at 17:58 UTC and answered reads at block 2,331,726, 19:00 UTC the same day.
