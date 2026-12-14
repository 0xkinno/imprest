# evidence.md

Every outside fact this project leans on, with where it was read and when. Numbers in the README come from here or from proof.md.

## E1. Occupational fraud in small organisations (ACFE)

Source: Association of Certified Fraud Examiners, *Occupational Fraud 2026: A Report to the Nations*.
PDF: https://www.acfe.com/en-us/-/media/files/acfe/pdfs/rttn/2026/2026-report-to-the-nations.pdf
Read: 2026-12-14. Each figure below was checked against the PDF text.

| Figure | Value | Page |
|---|---|---|
| Cases studied | 2,402 cases, investigated January 2024 to September 2025, in 143 countries and territories | 4, 7 |
| Share of revenue lost to fraud each year (CFE estimate) | 5% | 4 |
| Median duration before detection | 12 months | 4, 17 |
| Median loss, organisations with fewer than 100 employees | USD 126,000 (the highest of any size band) | 32 |
| Asset misappropriation | 90% of cases, median loss USD 100,000 | 12 |
| Billing schemes, fewer than 100 employees vs 100 or more | 28% vs 18% of cases | 34 (Figure 24) |
| Expense reimbursement schemes, same split | 19% vs 10% | 34 (Figure 24) |
| Theft of cash on hand, same split | 13% vs 8% | 34 (Figure 24) |
| Whistleblowing mechanism in place | 85% of larger organisations, about one quarter of small businesses | 44 |

Note: the regional counts in the report's Figure 1 do not add up to 2,402, so this project quotes no regional figure.

## E2. Gno session keys, as implemented at the mainnet release v1.8.1

Source tree: https://github.com/gnolang/gno/tree/v1.8.1 (read locally from a clone at tag v1.8.1, commit 296f29ac, on 2026-12-14).

| Fact | Where |
|---|---|
| A session is created with `MsgCreateSession` carrying a session public key, `AllowPaths`, `SpendLimit`, `SpendPeriod` and `ExpiresAt`; it is revoked with `MsgRevokeSession` | [tm2/pkg/sdk/auth/msgs.go](https://github.com/gnolang/gno/blob/v1.8.1/tm2/pkg/sdk/auth/msgs.go) |
| The ante handler looks up the session account for a signature that carries `session_addr`, and refuses an unknown or expired session | [tm2/pkg/sdk/auth/ante.go](https://github.com/gnolang/gno/blob/v1.8.1/tm2/pkg/sdk/auth/ante.go), lines 158 to 180 |
| Before charging any gas, the ante handler adds the gas fee and every message's spend for the signer, and refuses the transaction if that total is over what the session has left | [ante.go](https://github.com/gnolang/gno/blob/v1.8.1/tm2/pkg/sdk/auth/ante.go) lines 183 to 200, [spend.go](https://github.com/gnolang/gno/blob/v1.8.1/tm2/pkg/sdk/auth/spend.go) `sessionSpendTotal` |
| Gas fees count against the session's spend limit | [ante.go](https://github.com/gnolang/gno/blob/v1.8.1/tm2/pkg/sdk/auth/ante.go) lines 206 to 211 |
| Each message must match the session's `AllowPaths`, otherwise `SessionNotAllowedError` | [gno.land/pkg/gnoland/app.go](https://github.com/gnolang/gno/blob/v1.8.1/gno.land/pkg/gnoland/app.go) around line 1647 |
| A realm reads the session with `runtime.GetSessionInfo()`, which returns the session key's address, its end time, its paths and whether the call is a session | [gnovm/stdlibs/chain/runtime/native.gno](https://github.com/gnolang/gno/blob/v1.8.1/gnovm/stdlibs/chain/runtime/native.gno) line 32 |

## E3. Networks

| Network | Chain id | RPC | gnoweb |
|---|---|---|---|
| Onyx testnet | onyx-1 | https://rpc.onyx.testnets.gno.land:443 | https://onyx.testnets.gno.land |
| Mainnet | gnoland-1 | https://rpc.gno.land:443 | https://gno.land |

Package approval (GPAS): https://gpas.gno.land/ for mainnet, https://gpas.onyx.testnets.gno.land/ for Onyx. Read 2026-12-14.

## E4. Adena wallet calls used by the owner page

`AddEstablish`, `GetAccount`, `SwitchNetwork`, `AddNetwork` and `DoContract`, with message types `/vm.m_call`, `/vm.m_addpkg`, `/auth.m_create_session` and `/auth.m_revoke_session`. Docs: https://docs.adena.app/integrations/ (read 2026-12-14).

## E5. The people in this README

Ngozi, her kitchen and Tunde are illustrative characters used to explain the product. They stand for a real kind of business; they are not real people. The README describes the scene without that label, by design.
