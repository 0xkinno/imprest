# proof.md

Every number in the README comes from a line here, and every line here has a transaction hash, a block or a gnoweb URL. Lines are added as they happen; nothing is filled in ahead.

How the card side was run: a GitHub Actions job ([live demo workflow](.github/workflows/live-demo.yml)) opens the live site in headless Chromium, reads the public card key from the break page like any visitor, and uses the card page and the break page as a phone would. Each run keeps a video and a log of every transaction it broadcast; the run pages below hold them. After each run, [`web/scripts/verify.mjs`](web/scripts/verify.mjs) checks the book from the chain alone and ties each payment row to the transaction that made it.

## Deployments and setup

| Network | What | Transaction | Where to see it |
|---|---|---|---|
| Onyx (onyx-1) | Realm `gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest`, first version (two trees per line, see FINDINGS F3) | signed in Adena from the deploy page, 2026-12-15 | [realm home](https://onyx.testnets.gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest), live since 10:05 UTC |
| Onyx | Demo book setup in one signature: open the book, list Mama Bisi (cap 0.5 GNOT), create the card's session (3 GNOT a day, 60 days, this realm only) and register it | `edbe35f1ed…`, signed by the owner in Adena, read at block 1,876,409 | [the book](https://onyx.testnets.gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:book/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu) |
| gnoland-1 | Realm `gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest` with the paged ledger, signed in Adena from the deploy page, 2026-12-16 | `80e038586cbb1db3bc6981907044cd4036efa7c0b1b14b404ac05b1a9b52a53a`, block 2,330,777, 49,696,347 gas | [realm home](https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest). GPAS passed it at 17:58 UTC; gnoweb, `vm/qrender` and `TotalsJSON()` answered at block 2,331,726, 19:00 UTC ([check run](https://github.com/0xkinno/imprest/actions/runs/49866965669)) |
| gnoland-1 | First mainnet book in one signature, four messages: `OpenBook` "Kinnoski's Kitchen", `AddSupplier` Mama Bisi, peppers (`g1xpqv5yyltxkwm54jdhudrts5jc8spluuxd5k2f`, cap 0.2 GNOT), `/auth.m_create_session` for the card (900000 ugnot a day, ends 2026-12-31 06:31 UTC, `vm/exec` on this realm only) and `RegisterCard` Tunde, market runs (`g1mnux047clqxsdf26f6uz3uqf8enw76wxpxn2am`). Signed by the owner in Adena, 2026-12-17 | [`918d975b086dc747f80ab43103a35687453643ac3277792ef9d2fa961dc7546c`](https://gnoscan.io/transactions/details?chainId=gnoland-1&txhash=918d975b086dc747f80ab43103a35687453643ac3277792ef9d2fa961dc7546c), block 2,342,304, 06:31:33 UTC, `success:true`. Owner balance 41.164134 to 40.091591 GNOT | [the book on gnoweb](https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:book/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu). Read back at block 2,342,496: `BookJSON` lists the supplier and the card, `TotalsJSON` gives 1 book, 1 card, 0 payments, and the account's sessions list the card with its limits. `verify.mjs --net mainnet` held 10 of 10 at block 2,342,540 ([check run](https://github.com/0xkinno/imprest/actions/runs/49994914327)) |

## Card payments

### gnoland-1

Card `g1mnux047clqxsdf26f6uz3uqf8enw76wxpxn2am` ("Tunde, market runs"), supplier `g1xpqv5yyltxkwm54jdhudrts5jc8spluuxd5k2f` (Mama Bisi, peppers), book Kinnoski's Kitchen.

| # | Block | Amount (GNOT) | Purpose | Transaction | Read back |
|---|---|---|---|---|---|
| 1 | 2,344,720, 2026-12-17 09:09:13 UTC | 0.01 | peppers for the kitchen | [`bef738e5ac4ce68eb952a70ce73b5a20b70160d6b1ac2fcf3118b86dd170cc42`](https://gnoscan.io/transactions/details?chainId=gnoland-1&txhash=bef738e5ac4ce68eb952a70ce73b5a20b70160d6b1ac2fcf3118b86dd170cc42), `success:true`, 10,570,459 gas, fee 27,501 ugnot, storage 4,328 bytes (432,800 ugnot) | owner 40.091591 to 39.621290 GNOT; supplier holds 10000 ugnot, realm 0; session `spend_used` 470301 of 900000; [check run](https://github.com/0xkinno/imprest/actions/runs/50018008615) |

Signed on the phone by the card key; the owner's wallet was not asked. Day sheet: [2026-12-17](https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:book/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/day/2026-12-17).

### Onyx


Card `g1tp7fhly84qm6q4hhzmp0nh5frtdugmys0klk3d` ("Public test card"), supplier `g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5` (Mama Bisi, peppers).

| # | Network | Block | Amount (GNOT) | Purpose | Transaction | Run |
|---|---|---|---|---|---|---|
| 1 | Onyx | 1,877,230 | 0.05 | 3 baskets of tatashe | `78671D4619986012DCC118B646D733E3921CB1F8FA3559E77A3E054B8170D6C7` | [run](https://github.com/0xkinno/imprest/actions/runs/49536674870) |
| 2 | Onyx | 1,877,249 | 0.05 | 3 baskets of tatashe | `4710C99953A7CF57B2E6BE59EEF0F79B02C247535FF27D4F72EFE66582324FD1` | [run](https://github.com/0xkinno/imprest/actions/runs/49536927470) |
| 3 | Onyx | 1,877,251 | 0.04 | 2 kg of scotch bonnet | `B5E699526AC152411071F82CC8ACC958D9B1B8882B55C7E3107B41EEB2F53B81` | [run](https://github.com/0xkinno/imprest/actions/runs/49536927470) |
| 4 | Onyx | 1,877,320 | 0.05 | 3 baskets of tatashe | `15612E0DAF2A5A036E71E003A428FAB2FE4398BB77F774524DAF68BD8B88CE90` | [run](https://github.com/0xkinno/imprest/actions/runs/49537712831) |

Total: 4 payments, 0.19 GNOT, all to the listed supplier. Day sheet: [2026-12-15](https://onyx.testnets.gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:book/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/day/2026-12-15).

Payments that did not land, kept here because they taught us something (FINDINGS F3 and F3a): 15 tries before 12:10 UTC were charged 5,500 ugnot each and made no line, and the one whose log we kept had run out of gas at 5M gas wanted (`C34DB5CE1D…`, used 5,005,866); one at block 1,877,253 ran out at 12M (`BE78F5C08A…`, used 12,215,940); one at block 1,877,322 was refused because its storage deposit would have passed the day's float (`86717CB438…`).

## Break attempts

All seven tries from the break page, made with the same card on 2026-12-15 in [one run](https://github.com/0xkinno/imprest/actions/runs/49538728876).

| # | Attempt | Refused by | Reason on chain | Transaction |
|---|---|---|---|---|
| 1 | Spend more than today's float | the chain, before any block | `session spend limit would be exceeded: attempted=1590195ugnot, used=2437306ugnot, limit=3000000ugnot` | `9BD115800EB4…`, no block, no fee |
| 2 | Pay someone not on the list | Imprest | `imprest: supplier not on the list` | `623EED4D3C7A285A0D30BBF1614F76756059632F20E9AB0D033CEB02CABEA787`, block 1,877,418 |
| 3 | Go past a supplier's limit | the chain, before any block | `session spend limit would be exceeded: attempted=537501ugnot`; the float was nearly used, so the chain stopped it before the book's cap check could | `E72B82A7C8A4…`, no block, no fee |
| 4 | Add yourself as a supplier from the card | Imprest | `imprest: a card cannot change the book` | `D3B74F644A8C65AB1F2E4F4A8DAF324173C5A22A103D199358A4E7959537D1F8`, block 1,877,420 |
| 5 | Use the card outside Imprest | the chain, before any block | `msg vm/exec (path "gno.land/r/demo/counter") not permitted by session AllowPaths [vm/exec:gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest]` | `923DDEE4D816…`, no block, no fee |
| 6 | Pay without saying what for | Imprest | `imprest: say what it was for (3 to 80 characters)` | `1E9B3871324FC2F5D5B33C9DE7E817BF337421FE970F8396F555C4C95959A310`, block 1,877,422 |
| 7 | Attach a made-up receipt | Imprest | `imprest: receipt fingerprint must be 64 hex characters` | `C549241713E2320C0474DA6AD2552B1CD3D671CF94C1108BA877019C0678351E`, block 1,877,423 |

7 of 7 refused: 3 by the chain before any fee, 4 by the book.

## Requests

| # | Network | Request | Decision | Transaction |
|---|---|---|---|---|
| 1 | Onyx | 0.2 GNOT to an unlisted seller, "Gas refill, Oshodi", for "cooking gas, 12.5 kg refill" | open, waiting on the owner ([requests](https://onyx.testnets.gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:requests/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu)) | `CEF30D9F46A36A6C2616948DBEB014A2C2CA49DD65DFC06E3165DB172860C5F7`, block 1,877,425 |

## Independent check

[Run 49539149437](https://github.com/0xkinno/imprest/actions/runs/49539149437), block 1,877,451: 10 of 10 checks held. The book's totals equal its own rows, line numbers run without a gap, every card line went to a listed supplier under its cap, the card's session may call this realm and nothing else, the realm's own address holds 0 ugnot, and each of the 4 rows sits in a block whose transaction made it, with the same hash the browser saw.

Mainnet, [run 50018008615](https://github.com/0xkinno/imprest/actions/runs/50018008615), block 2,344,774: 10 of 10 checks held on Kinnoski's Kitchen after its first payment. V10 found transaction `BEF738E5AC4CE68EB952A70CE73B5A20B70160D6B1AC2FCF3118B86DD170CC42` at block 2,344,720 on its own and tied the payment row to it. V8 read the card's session at 470301 of 900000 ugnot.
