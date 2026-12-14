# FINDINGS.md

What building Imprest taught us about Gno session keys, written for the next person who builds on them. Each finding says how it was checked.

## F1. A phone can sign as a session with nothing but its own key

The JavaScript clients fill `session_addr` with an empty string, so a session-signed transaction has to be built by hand. Imprest's card page does it in `web/lib/card/sign.ts`: it signs the standard sign bytes (chain id, the **session account's own** account number and sequence, fee, messages, memo, as sorted JSON) and sets `session_addr` to the card address in the signature.

Checked offline on 2026-12-14 with `scripts/check-signer`: a transaction built by the browser code was decoded by tm2's own Go types and its signature verified against session account 4217, sequence 3. The same signature with sequence 4 failed, so a replay is refused. Still to confirm on Onyx: the first live card payment (proof.md).

## F2. The chain refuses an overspend before it charges gas

`sessionSpendTotal` adds the gas fee and the coins every message sends for the signer, and the ante handler refuses the transaction when that total is more than what the session has left, before any fee is taken. So a card cannot burn the owner's gas with doomed payments. (gno v1.8.1, `tm2/pkg/sdk/auth/ante.go` and `spend.go`; see evidence.md E2.)

## F3. Gas and storage deposits come out of the float

Fees count against `SpendLimit`, and a payment line that the realm stores also costs a storage deposit. The card page keeps a margin of 0.12 GNOT for that and says so next to the amount: "about N GNOT of gas comes out of the float too". The owner page labels the daily float "gas counts against it".

## F4. A realm cannot fake a session in tests

`runtime.GetSessionInfo()` has no test helper, so the realm's unit tests cover the owner side and every refusal that does not depend on the session. The card side (a card cannot change the book, a card can only pay listed suppliers under their caps) is proved on chain by the break campaign, each attempt with its transaction hash in proof.md.

## F5. One signature can create the card and register it

Adena accepts `/auth.m_create_session` and `/vm.m_call` in the same `DoContract` request. Imprest sends both, so the chain session and the realm's card entry appear together or not at all. The owner page test (`web/tests/pages.spec.ts`) asserts the pair and its fields against a stand-in wallet.

## Open risks

- **Transferable GNOT on mainnet.** If `ugnot` is still in `params/bank:p:restricted_denoms` on gnoland-1, any call that sends ugnot fails, and Imprest cannot pay a supplier there. This must be checked before the mainnet deploy.
- **Package approval.** Mainnet and Onyx packages wait for GPAS approval before they run.
