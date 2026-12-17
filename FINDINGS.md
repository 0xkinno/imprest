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

## F6. What one mainnet setup costs, measured and then paid

A filetest of the paged realm (gno v1.8.1, `OpenBook` + `AddSupplier` + `RegisterCard` in one run) reports 10,642 new bytes and 2,302,724 gas, so the book page tells the owner to expect about 1.0642 GNOT of storage deposit plus the network fee. The real setup on gnoland-1 (tx `918d975b…546c`, block 2,342,304) moved the owner from 41.164134 to 40.091591 GNOT, 1.072543 GNOT in all, which leaves under 0.01 GNOT for the fee once the measured deposit is taken out. The supplier and card alone account for 4,342 of those bytes, so a second card or supplier costs well under half a GNOT.

The card's session, read back from `auth/accounts/<owner>/sessions`, holds exactly what the page asked for: `spend_limit` 900000ugnot, `spend_period` 86400, `expires_at` 14 days after the block, and one allowed path, `vm/exec:gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest`. Since the storage deposit of each payment line also counts against that float (F3), the 0.9 GNOT a day carries two or three small payments on the paged ledger (about 0.1 GNOT of deposit and 0.03 of fee a line), where the first realm's 0.56 GNOT a line would have allowed one.

## F7. The first payment of a book costs the most

The first card payment on gnoland-1 ([`bef738e5…cc42`](https://gnoscan.io/transactions/details?chainId=gnoland-1&txhash=bef738e5ac4ce68eb952a70ce73b5a20b70160d6b1ac2fcf3118b86dd170cc42), block 2,344,720) stored 4,328 bytes, a deposit of 432,800 ugnot, for a 10,000 ugnot payment. The filetest average for later lines in the paged ledger is about 1,000 bytes. The first line also creates the book's first ledger page and its first day entry, and those objects are paid once. The card page had budgeted 0.15 GNOT of deposit a line on mainnet; it now budgets 0.45 GNOT, so the float warning on the phone is never lower than what the chain will count.

Checked on 2026-12-17 from four reads that agree to the unit: the transaction's `StorageDepositEvent` (`bytes_delta` 4328, `fee_delta` 432800ugnot), the owner's balance (40.091591 to 39.621290 GNOT, 470,301 ugnot), the session's `spend_used` (470301ugnot = 10,000 paid + 27,501 fee + 432,800 deposit) and the supplier's balance (10000ugnot).

## F8. A filetest predicts the mainnet deposit exactly

`gno test -v` prints each filetest's storage change. A filetest that replays the mainnet setup (the same three calls, addresses and names as `918d975b…546c`) reports `imprest:+10642b`, and gnoland-1 charged 10,642 bytes for that transaction. CI greps for that line, so a change to the realm that makes a setup cost more fails the build before it reaches a chain. Gas does not match as closely (2,269,483 in the filetest against 2,302,724 for the real transaction, which also created the card's session), so the deposit, not the gas, is the figure to plan with.

The same harness cannot set a session account, so a card's `Pay` and `Ask` cannot be replayed this way (F4). Their first-line cost (F7) was measured on chain instead.

## Open risks

- **Transferable GNOT on mainnet.** Answered on 2026-12-16: `params/bank:p:restricted_denoms` is empty on gnoland-1 at block 2,330,862, so a call that sends ugnot is not refused for the denom. A real book, supplier and card were set up there on 2026-12-17 (F6); a real card payment on mainnet has not been made yet.
- **Package approval.** Mainnet and Onyx packages wait for GPAS approval before they run. On gnoland-1 the realm was published at block 2,330,777, passed GPAS at 17:58 UTC and answered reads at block 2,331,726, 19:00 UTC the same day.
