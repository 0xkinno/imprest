# Imprest

[![Live app](https://img.shields.io/badge/live_app-imprest--lyart.vercel.app-34507f?style=flat-square)](https://imprest-lyart.vercel.app)
[![CI](https://github.com/0xkinno/imprest/actions/workflows/ci.yml/badge.svg)](https://github.com/0xkinno/imprest/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-141d31?style=flat-square)](LICENSE)
[![Demo video](https://img.shields.io/badge/demo_video-2%3A56_on_YouTube-b98a2e?style=flat-square)](https://youtu.be/ZUYA1ZmZWIw)

**Petty cash your staff can spend but can never overspend. The money stays in your wallet until they pay.**

![The Imprest landing page](docs/img/banner.png)

Ngozi runs a catering kitchen, and at six every morning Tunde is at the market buying peppers, meat and gas with cash she counted out the night before. With Imprest, Tunde carries a card on his phone instead of an envelope: it can spend 5 GNOT today, only with the sellers Ngozi listed, and not a coin more. Every payment leaves her wallet at the moment he pays, says what it was for, and is on her evening sheet before he is back in the kitchen.

[![Watch the Imprest demo on YouTube, 2:56](docs/img/demo-video-mainnet.jpg)](https://youtu.be/ZUYA1ZmZWIw)

<sub>The demo film (2:56): Ngozi, Tunde and Mama Bisi, the landing page, the first mainnet book signed in Adena, the break page and the proof, on YouTube.</sub>

## Product links

| | |
|---|---|
| Live app | [imprest-lyart.vercel.app](https://imprest-lyart.vercel.app) |
| Mainnet realm (gnoland-1) | [gno.land/r/g1t2tz2fpa…/imprest](https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest), published at block 2,330,777. The same key and path as Onyx |
| First mainnet book | [Kinnoski's Kitchen on gnoweb](https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:book/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu), opened at block 2,342,304 in [`918d975b…`](https://gnoscan.io/transactions/details?chainId=gnoland-1&txhash=918d975b086dc747f80ab43103a35687453643ac3277792ef9d2fa961dc7546c) |
| First mainnet card payment | 0.01 GNOT to Mama Bisi, signed by the card key alone, block 2,344,720 in [`bef738e5…`](https://gnoscan.io/transactions/details?chainId=gnoland-1&txhash=bef738e5ac4ce68eb952a70ce73b5a20b70160d6b1ac2fcf3118b86dd170cc42) |
| Onyx realm | [onyx.testnets.gno.land/r/g1t2tz2fpa…/imprest](https://onyx.testnets.gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest) |
| Proof of the live run | [proof.md](proof.md): every payment, refusal and request with its transaction |
| Today's day sheet on gnoweb | [kinnoski's kitchen, 2026-12-15](https://onyx.testnets.gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:book/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/day/2026-12-15) |
| Demo video | [youtu.be/ZUYA1ZmZWIw](https://youtu.be/ZUYA1ZmZWIw), 2:56 |
| DoraHacks | Gnome Tavern BUIDL |

## On mainnet

Imprest is published on Gno.land mainnet at the same path as on Onyx, from the same key. Everything in this table was read from gnoland-1 itself.

| | |
|---|---|
| Realm | [`gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest`](https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest) |
| Published in | `80e038586cbb1db3bc6981907044cd4036efa7c0b1b14b404ac05b1a9b52a53a`, a `/vm.m_addpkg` signed in Adena from the app's deploy page, block 2,330,777, 2026-12-16 |
| Network approval | GPAS passed the package at 17:58 UTC. The realm answered its first read, and its gnoweb page opened, at block 2,331,726 at 19:00 UTC |
| What the deploy cost | 49,696,347 gas. The account went from its 50 GNOT grant to 49.945334 GNOT |
| Can a card pay there? | Yes. `params/bank` lists no restricted denoms on gnoland-1, so `Pay` can move ugnot from the owner to a supplier |
| Which ledger | The paged ledger. The first line of a book stored 4,328 bytes on gnoland-1, because it also creates the ledger's first page and the day index. Later lines in a page measure about 1,000 to 1,200 bytes in filetests, against 5,606 a line on the first Onyx realm |
| Packages it imports | `gno.land/p/nt/avl/v0` and `gno.land/p/nt/ufmt/v0`, both present on gnoland-1 |
| Read it yourself | The realm's own [rules page](https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:rules) and the [first book](https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:book/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu) on gnoweb. `node web/scripts/verify.mjs g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu --net mainnet` rebuilds that book from the chain |

### The first book on mainnet

One Adena signature on 2026-12-17 opened a real book on gnoland-1, listed its first supplier and issued its first card. The transaction carries four messages, and the chain ran all four or none.

![Adena showing the four messages, then the submitted transaction](docs/img/mainnet-setup.jpg)

| | |
|---|---|
| Transaction | [`918d975b086dc747f80ab43103a35687453643ac3277792ef9d2fa961dc7546c`](https://gnoscan.io/transactions/details?chainId=gnoland-1&txhash=918d975b086dc747f80ab43103a35687453643ac3277792ef9d2fa961dc7546c), block 2,342,304, 06:31:33 UTC, `msg:0, success:true` |
| Message 1, `/vm.m_call OpenBook` | The book "Kinnoski's Kitchen", owner `g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu` |
| Message 2, `/vm.m_call AddSupplier` | "Mama Bisi, peppers" at `g1xpqv5yyltxkwm54jdhudrts5jc8spluuxd5k2f`, at most 0.2 GNOT a payment. A second account in the owner's own Adena |
| Message 3, `/auth.m_create_session` | The card key, made on the phone. The chain holds it as a session of the owner's account: 900000 ugnot every 86,400 seconds, ending 2026-12-31 06:31 UTC, allowed only `vm/exec` on this realm |
| Message 4, `/vm.m_call RegisterCard` | "Tunde, market runs" at `g1mnux047clqxsdf26f6uz3uqf8enw76wxpxn2am`, issued at block 2,342,304 |
| What it cost | The wallet went from 41.164134 to 40.091591 GNOT. The realm's own setup test measures 10,642 new bytes, about 1.0642 GNOT of storage deposit, and the rest is the network fee |
| Read back from the chain | `verify.mjs --net mainnet` holds 10 of 10 at block 2,342,540. `BookJSON` returns the book, the supplier and the card. `TotalsJSON` returns 1 book, 1 card, 0 payments. `auth/accounts/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/sessions` returns the card with its float, period, end date and allowed path |
| The card key | Made in the phone's browser and kept there. Only its public key went into the transaction, so the owner's wallet never saw it and no one else holds it |

### The first card payment on mainnet

On 2026-12-17 Tunde's card paid Mama Bisi from the card page on the phone. The card key signed it as a session of the owner's account, so Adena never opened, and the money left the owner's wallet at that moment.

| | |
|---|---|
| Transaction | [`bef738e5ac4ce68eb952a70ce73b5a20b70160d6b1ac2fcf3118b86dd170cc42`](https://gnoscan.io/transactions/details?chainId=gnoland-1&txhash=bef738e5ac4ce68eb952a70ce73b5a20b70160d6b1ac2fcf3118b86dd170cc42), block 2,344,720, 09:09:13 UTC, `msg:0, success:true` |
| The call | `/vm.m_call Pay("g1xpqv5yyltxkwm54jdhudrts5jc8spluuxd5k2f", 10000, "peppers for the kitchen", "")` with exactly 10000 ugnot attached, signed by `g1mnux047clqxsdf26f6uz3uqf8enw76wxpxn2am` |
| Events | Two bank transfers, owner to realm to supplier, 10000 ugnot each, then the realm's own `Paid` event naming the owner, card, supplier and amount |
| Where the money went | Mama Bisi's address holds 10000 ugnot. The realm holds 0 ugnot afterwards, so nothing waits inside it |
| What it cost | 10,570,459 gas of 25,000,000 wanted, a fee of 27,501 ugnot, and a storage deposit of 4,328 bytes, 432,800 ugnot. The owner went from 40.091591 to 39.621290 GNOT, exactly 470,301 ugnot |
| What the chain counted | The card's session `spend_used` is 470301 of 900000 ugnot: the payment, the fee and the deposit, to the unit |
| Read back | `BookJSON` gives 1 payment and 0.01 GNOT paid, on the supplier and on the card. `verify.mjs --net mainnet` holds 10 of 10 at block 2,344,774 and ties the row to this transaction on its own ([check run](https://github.com/0xkinno/imprest/actions/runs/50018008615)). The day sheet is on [gnoweb](https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:book/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/day/2026-12-17) |

The site's network switch reads either chain. The public card on the break page stays on Onyx, so a stranger's tries cost nothing real. On mainnet the book page offers one panel that does all four steps in one signature, with a card made on the owner's own phone.

## Screens

<table>
<tr>
<td width="50%"><img src="docs/img/screen-book.png" alt="The owner's book with today's sheet"><br><sub><b>The owner's book.</b> Suppliers, cards and today's sheet in one place.</sub></td>
<td width="50%"><img src="docs/img/screen-card.png" alt="A staff card on a phone"><br><sub><b>The staff card.</b> One tap pays a listed supplier from the owner's wallet.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/img/screen-break.png" alt="A refused payment on the break page"><br><sub><b>Try to break it.</b> A real card, and the chain refusing it.</sub></td>
<td width="50%"><img src="docs/img/screen-explore.png" alt="Every book on the chain"><br><sub><b>Explore.</b> Every book and payment, read straight from the realm.</sub></td>
</tr>
</table>

## A day with Imprest

| Time | Who | What happens |
|---|---|---|
| The night before | Ngozi | Opens her book, lists Mama Bisi for peppers with a 2 GNOT ceiling, and issues Tunde a card worth 5 GNOT a day. One Adena signature. |
| 06:12 | Tunde | Pays Mama Bisi 1.25 GNOT for two baskets of tatashe. The coins leave Ngozi's wallet and land with Mama Bisi in the same block. |
| 06:40 | Tunde | Tries to pay the cloth stall, which is not on the list. The book refuses. He files a request instead, with the amount and the reason. |
| 07:05 | Tunde | Tries to buy more than today's float allows. The chain refuses before any fee is taken. |
| 09:30 | Ngozi | Sees the request on her book, approves and pays it in one signature, and lists the seller for next time. |
| 21:00 | Ngozi | Reads the day sheet: every payment, who made it, what it was for, the receipt fingerprint, and the two tries that were stopped. |

Nothing in that day needed cash counted out, a shared password, or trust that the envelope came back full.

## The problem

Petty cash is where small businesses quietly lose money. The ACFE's *Occupational Fraud 2026: A Report to the Nations* studied 2,402 cases in 143 countries and found:

- organisations with fewer than 100 employees had the highest median loss of any size band, **USD 126,000** per case;
- billing schemes showed up in **28%** of small-organisation cases against 18% in larger ones, expense reimbursement schemes in **19%** against 10%, and theft of cash on hand in **13%** against 8%;
- a typical case ran **12 months** before anyone found it;
- **85%** of larger organisations have a way to report fraud, against about **one quarter** of small businesses.

Source: [ACFE, Report to the Nations 2026 (PDF)](https://www.acfe.com/en-us/-/media/files/acfe/pdfs/rttn/2026/2026-report-to-the-nations.pdf), pages 4, 32, 34 and 44. Each figure is checked in [evidence.md](evidence.md#e1-occupational-fraud-in-small-organisations-acfe).

The cash envelope has two faults no amount of honesty fixes. The money leaves the owner before anyone knows what it is for, and the record arrives last, as crumpled paper.

## The solution: two locks

A card is a **Gno session key** held on the staff member's phone. Every payment has to pass two locks, one after the other:

1. **The chain's lock.** When Ngozi issues a card, Gno.land itself records how much it may spend per day (network fees included), the date it stops working, and the one realm it may call. The chain checks these before Imprest runs at all. Nothing in Imprest's code can widen them.
2. **The book's lock.** Imprest's realm then checks Ngozi's own rules: the supplier is on her list, the amount is under that supplier's ceiling, the payment says what it was for, and the caller is a card of this book, never the owner's key in disguise. A card can pay and ask. It can never change the book.

Anything that fails the book's rules can become a **request**: Tunde asks, Ngozi approves and pays in one Adena signature, or declines. The money only moves when a listed supplier is paid, straight from Ngozi's wallet to theirs.

## Why this belongs on Gno.land

A spending limit is only as strong as the thing that enforces it. In most wallets a limit is a promise made by an app, and the key underneath can still do anything. Gno.land v1.8.1 ships session keys in the chain itself: the owner signs once to say "this key may spend this much per day, until this date, on this one realm", and every node checks it before any realm code runs. Imprest builds the second lock on top, in plain Gno, where anyone can read it on gnoweb.

| Approach | Where the money waits | Who can overspend | What the owner sees |
|---|---|---|---|
| Cash envelope | In the staff member's pocket, from the night before | Anyone holding the envelope | A paper note, at the end of the day |
| Shared wallet key | In a wallet every staff member can fully control | Anyone holding the key | The chain history, with no purpose or supplier attached |
| Owner signs every purchase | In the owner's wallet | No one, but the owner must be awake at six | Everything, at the cost of the owner's morning |
| **Imprest** | **In the owner's wallet, until the moment a listed supplier is paid** | **No one: the chain stops the float, the book stops the rest** | **Every payment, with its purpose, live** |

## Explore in 2 minutes

No wallet needed:

1. Open the realm's rules page on gnoweb (`…/imprest:rules`). Every refusal is listed with the lock that enforces it.
2. Open the app's **Try to break it** page. A live card is there with its private key published on the page.
3. Press **Spend more than today's float**. The chain refuses it before any fee is charged, and the page shows the transaction.
4. Press **Add yourself as a supplier from the card**. This time the book refuses it: a card cannot change the book.
5. Open the demo book on gnoweb and see today's payments, each with its purpose and receipt fingerprint, and the open request waiting on the owner with its approve and decline links.

With Adena on gnoland-1 (real GNOT) or on Onyx (test GNOT from the faucet):

6. Open **Owner book**, connect Adena, name your book and list a supplier.
7. Open the card link on your phone. It shows a card code; paste it into **Issue a card** and sign once.
8. Pay the supplier from the phone. Watch the float bar drop on both screens and the supplier's balance rise on gnoweb.

## Architecture

```mermaid
flowchart LR
  subgraph Phone["Staff phone"]
    K["Card key<br/>made and kept on the phone"]
  end
  subgraph Owner["Owner's browser"]
    A["Adena<br/>owner's own key"]
  end
  subgraph Chain["Gno.land"]
    S["Session check<br/>limit · end date · allowed realm"]
    R["Imprest realm<br/>gno.land/r/…/imprest"]
    W["Owner's wallet"]
    P["Supplier's address"]
    G["gnoweb<br/>Render views"]
  end
  A -- "create_session + RegisterCard<br/>(one signature)" --> S
  A -- "list suppliers · approve · decline" --> R
  K -- "Pay / Ask, signed as a session" --> S
  S -- "passes" --> R
  W -- "coins attached to the call" --> R
  R -- "forwards in full" --> P
  R --> G
```

The two locks, side by side:

```
  card signs "Pay 1.25 GNOT to Mama Bisi, for peppers"
                      |
         +------------v-------------+
         |  LOCK 1  Gno.land        |  float left today >= 1.25 + fee ?
         |  session account         |  before the end date ?
         |                          |  calling gno.land/r/.../imprest only ?
         +------------+-------------+
                      | yes                          no -> refused, no fee taken
         +------------v-------------+
         |  LOCK 2  Imprest realm   |  a card of this book, not retired ?
         |  imprest.gno, card.gno   |  supplier listed, under its ceiling ?
         |                          |  purpose given, receipt well formed ?
         +------------+-------------+
                      | yes                          no -> refused, or filed as a request
                      v
        owner's wallet --1.25 GNOT--> supplier
```

## Product flow

```mermaid
sequenceDiagram
  actor N as Ngozi (owner)
  actor T as Tunde (staff phone)
  participant C as Gno.land
  participant I as Imprest realm
  participant S as Supplier
  T->>T: open card link, key made on the phone
  T-->>N: card code (public key)
  N->>C: one signature: create_session + RegisterCard
  T->>C: Pay(supplier, amount, purpose, receipt)
  C->>C: session check: limit, end date, allowed realm
  C->>I: run as Ngozi, coins attached
  I->>I: listed? under ceiling? purpose?
  I->>S: forward the amount in full
  T->>C: Pay more than the float
  C-->>T: refused: session spend limit
  T->>I: Ask(unlisted seller, amount, purpose)
  N->>I: Approve and pay (one signature)
  I->>S: paid from Ngozi's wallet
```

## How session keys work here

When the owner issues a card, the page sends one Adena request with two messages:

| Message | Field | Value Imprest sets |
|---|---|---|
| `/auth.m_create_session` | `creator` | the owner's address |
| | `session_key` | the phone's public key (`/tm.PubKeySecp256k1`) |
| | `allow_paths` | `["vm/exec:gno.land/r/<deploy address>/imprest"]` |
| | `spend_limit` | the daily float, for example `5000000ugnot` |
| | `spend_period` | `86400` (one day) |
| | `expires_at` | the end date, in unix seconds |
| `/vm.m_call` | `func` | `RegisterCard(cardAddress, label)` |

The phone then signs its own transactions: standard sign bytes with the **session account's** account number and sequence, and `session_addr` set to the card address. The chain runs the call as the owner, so coins attached to `Pay` come from the owner's wallet. Inside the realm, `runtime.GetSessionInfo()` tells Imprest whether the caller is a card, and which one. The exact source lines are in [evidence.md](evidence.md#e2-gno-session-keys-as-implemented-at-the-mainnet-release-v181).

## The realm

Source: [`gno/r/imprest`](gno/r/imprest). Every callable function takes `cur realm` first and checks its caller.

| Call | Who may call it | What it does |
|---|---|---|
| `OpenBook(name)` | the owner | opens a book under the owner's address |
| `AddSupplier(addr, name, cap)` / `RemoveSupplier(addr)` | the owner | keeps the list of sellers and each one's ceiling |
| `RegisterCard(card, label)` / `RetireCard(card)` | the owner | issues a card, sent together with the session in one signature, or ends it |
| `Approve(id, list, cap)` / `Decline(id)` | the owner | answers a request, and can list the seller at the same time |
| `Pay(supplier, amount, purpose, receipt)` | a card of this book | pays a listed supplier from the owner's wallet |
| `Ask(supplier, name, amount, purpose)` | a card of this book | files a request the owner can approve |

Everything the app shows is read straight from the realm, with no server and no database in between:

| Read | Path or function |
|---|---|
| Home and totals | `gno.land/r/<deploy address>/imprest` |
| The rules, with the lock behind each one | `…/imprest:rules` |
| A book, page by page | `…/imprest:book/<owner>` and `…:book/<owner>/page/<n>` |
| One day's sheet | `…/imprest:book/<owner>/day/<YYYY-MM-DD>` |
| One card | `…/imprest:card/<owner>/<card>` |
| Open requests | `…/imprest:requests/<owner>` |
| For the web app | `BookJSON`, `SupplierListJSON`, `CardJSON`, `DaySheetJSON`, `RequestsJSON`, `TotalsJSON` |

The gnoweb pages double as a second front end for the owner. Each supplier row has a remove link, each active card a retire link, and each open request has approve, approve and list, and decline links. Every one opens the chain's own signing form with the arguments already filled in, and an approval carries the exact amount to attach. The realm still checks who signs, so the links are safe for anyone to see.

## The rules

| A card tries to | Refused by |
|---|---|
| spend more than today's float, network fee included | the chain: session spend limit |
| pay after its end date | the chain: session end date |
| call any other realm, send coins directly or run a script | the chain: session allowed paths |
| create sessions or upload code | the chain: never allowed for a session |
| pay a supplier that is not listed | Imprest: `supplier not on the list` |
| pay more than the supplier's ceiling | Imprest: `over this supplier's cap` |
| pay without saying what for | Imprest: `say what it was for` |
| attach a different amount than it records | Imprest: `attached ugnot must equal the amount` |
| call through another realm | Imprest: `call directly, not through another realm` |
| list a supplier, issue or retire a card, approve or decline | Imprest: `a card cannot change the book` |
| pay after the owner retired it | Imprest, and the chain once the session is revoked |

The realm prints this same table at its `:rules` path, with links to the source of each check.

## Live numbers

Every figure here comes from [proof.md](proof.md), where each line carries its transaction hash and block. The card side was driven from a headless browser on GitHub Actions, using the same pages a phone uses, against the live site and the live chain.

| Measure | Onyx (onyx-1) | Mainnet | Read from |
|---|---|---|---|
| Card payments that landed | **4**, 0.19 GNOT, all to the listed supplier | **1**, 0.01 GNOT, to the listed supplier, signed by the card key alone | proof.md, payments |
| Break attempts refused | **7 of 7**: 3 by the chain before any fee, 4 by the book | not run: the public card stays on Onyx | proof.md, break attempts |
| Requests filed for the owner | **1**, waiting on her decision | 0 | proof.md, requests |
| Independent checks that held | **10 of 10** at block 1,877,451 | **10 of 10** at block 2,344,774, after the first payment | proof.md, independent check |
| Storage held per payment line | 5,606 bytes (first realm) | 4,328 bytes for the book's first line, measured; about 1,000 to 1,200 for later lines in filetests | FINDINGS F3, F7 |
| Books open | 1, the builder's | 1, Kinnoski's Kitchen, block 2,342,304 | proof.md |
| People outside the builder using a card | none yet | none yet | proof.md |

## Check it yourself

You do not have to trust this page, the app, or the realm's own totals. [`web/scripts/verify.mjs`](web/scripts/verify.mjs) is a single file with no dependencies that talks to a Gno node directly, rebuilds the book from its payment rows and checks ten things:

```
$ node web/scripts/verify.mjs --net onyx
PASS  V1  every payment row is accounted for in the book total
PASS  V2  payment numbers run 1, 2, 3 with no gap
PASS  V3  each card's own total matches its payment rows
PASS  V4  every card payment went to a listed supplier
PASS  V5  no card payment is above its supplier's cap
PASS  V6  every payment says what it was for; receipts are fingerprints only
PASS  V7  each live card may call this realm and nothing else
PASS  V8  no card has spent past its chain limit this period
PASS  V9  the realm holds no money; payments pass straight through
PASS  V10 every payment row sits in a transaction that made it

  #  block      ugnot  transaction                                                       purpose
  1  1877230     50000  78671D4619986012DCC118B646D733E3921CB1F8FA3559E77A3E054B8170D6C7  3 baskets of tatashe
  ...
10 of 10 checks held at block 1877451.
```

V10 fetches the block at each row's height, finds the transaction that names this realm and the call, and prints its hash. The hashes match the ones the browser saw when it paid, so a row cannot exist without the payment that made it.

## What one payment costs the chain

A card's daily float pays for three things: the money, the network fee, and the storage deposit the payment line locks (100 ugnot per byte). The deposit turned out to be the largest of the three, so the ledger was rebuilt around it.

| | First realm (Onyx) | Paged ledger (mainnet) |
|---|---|---|
| How a line is kept | a pointer in two AVL trees, by number and by day | a plain value in a page of 16, plus one index entry per day |
| Storage per line | 5,606 bytes, about 0.56 GNOT held | about 1,000 to 1,200 bytes, about 0.1 to 0.12 GNOT held |
| Gas for 11 lines | 7.60M | 4.65M |
| A 3 GNOT float carries | about 4 payments of 0.05 GNOT | about 15, at the Onyx fee |

Measured with gno v1.8.1 filetests and confirmed on Onyx, where a 0.05 GNOT payment moved the card's session `spend_used` by about 0.6 GNOT. On gnoland-1 the first card payment moved it by 470,301 ugnot: 10,000 to the supplier, 27,501 of fee and 432,800 of deposit. That first line cost more than the filetest average because it also made the ledger's first page and the first day entry, so the card page now budgets up to 0.45 GNOT of deposit on mainnet. Details and method: [FINDINGS F7](FINDINGS.md#f7-the-first-payment-of-a-book-costs-the-most).

## When something goes wrong

| What happens | What it costs | What the owner does |
|---|---|---|
| A phone is lost or stolen | At most what is left of today's float, and only to listed suppliers | Retires the card from the book; the session ends on its date anyway |
| A staff member and a supplier collude | At most one supplier's ceiling per payment, every payment named and on the sheet | Lowers the ceiling or removes the supplier |
| A seller is not on the list | Nothing: the book refuses, and the card can file a request | Approves, declines, or lists the seller |
| Someone copies the card code | Nothing: the card code is a public key, and paying needs the private key on the phone | No action needed |
| The owner forgets to retire a card | Nothing after its end date: the chain stops it | Picks shorter end dates |

## What Imprest does not do yet

- Money is GNOT, paid to a supplier's g1 address. It is not naira or dollars, and Imprest does not pretend otherwise.
- The receipt photo stays on the phone; only its SHA-256 fingerprint goes on chain. Imprest proves a receipt existed, not what it says.
- One book per owner address, up to 64 suppliers, 64 cards and 32 open requests.
- A card key lives in one phone's browser storage. A lost phone means the owner retires the card and issues a new one.
- A card asks for a fixed gas budget (25M on Pay) and pays the fee on that budget. Simulating each payment first would let it ask for what it needs.
- Onyx runs the first realm, which cannot be changed in place. gnoland-1 runs the paged ledger, published on 2026-12-16.
- On gnoland-1 one book, one supplier and one card are open, with one card payment. No one outside the builder holds a mainnet card yet.

## Tests

- **Realm, 47 tests.** 19 unit tests in [`imprest_test.gno`](gno/r/imprest/imprest_test.gno) run a full day end to end, the ledger across page edges, every owner and card refusal, the owner's key posing as a card, calls through another realm, stray transfers, the request flow, supplier removal and relisting, the book's size limits, paging, the ready-to-sign owner links on gnoweb, and escaping in the JSON and Markdown views.
- **Realm filetests, 28.** [`gno/r/imprest/filetests`](gno/r/imprest/filetests) call the realm through its public functions exactly as a transaction does, each with its expected output or its exact refusal checked against a golden file: a second book, a blank, long or control-character name, a stranger listing a supplier, a zero cap, a bad address, the owner's own address as a card, a card registered twice, retiring an unknown card, removing an unlisted supplier, approving or declining a missing request with and without coins attached, the owner's master key trying to pay or ask, another realm opening a book, listing a supplier or paying on someone's behalf, the 65th supplier and the 65th card, and one owner touching another's book. Six more read back the JSON views, the gnoweb pages and the effects of relisting, removal and retirement.
- **The mainnet setup, replayed.** [`z_mainnet_setup_replay_filetest.gno`](gno/r/imprest/filetests/z_mainnet_setup_replay_filetest.gno) runs the same `OpenBook`, `AddSupplier` and `RegisterCard` with the same addresses and names as transaction `918d975b…`. The test runner reports 10,642 new bytes, exactly the deposit gnoland-1 charged, so the cost of a setup is known before anyone signs. CI fails if that number moves.
- **What the tests cannot reach.** gno v1.8.1 has no way to set a session account in a test, so `Pay` and `Ask` from a card are covered by unit tests on the realm's internal functions and then proved on chain: the Onyx live run and the first mainnet payment above. CI runs `gno test` and `gno lint` on gno v1.8.1.
- **Web.** Playwright opens every page on an iPhone, a Pixel, an iPad Mini and two desktop sizes, with motion on and with reduced motion, and fails on any console error, any sideways scroll, a hidden nav, or a pay button out of thumb reach. A separate test moves the pointer and scrolls over the 3D hero to prove the headline is never covered.
- **Signing.** [`scripts/check-signer`](scripts/check-signer) checks that the phone's sign bytes match what a Gno node expects for a session transaction.
- **Live.** [`live-demo.yml`](.github/workflows/live-demo.yml) drives the deployed site in headless Chromium with the public card: real payments, the seven break tries and a request, each recorded on video with its transaction log, then runs the independent check. Nothing in that run is mocked.

## Repository

```
gno/r/imprest/      the realm: books, cards, suppliers, requests, gnoweb views
web/app/            pages: landing, book, card, break, explore, deploy
web/components/     the 3D island hero, ledger UI, capsule nav
web/lib/            Adena, the card key, session signing, chain reads
web/tests/          Playwright suites and a stand-in for the Gno RPC
web/live/           the live run: real payments and break tries in headless Chromium
web/scripts/        verify.mjs, the independent book check
scripts/            signer checks
docs/img/           README images, retaken by CI on request
```

## Run it yourself

```bash
# the realm (gno v1.8.1, from a gno checkout's examples workspace)
cp -r gno/r/imprest "$GNOROOT/examples/gno.land/r/<your address>/imprest"
cd "$GNOROOT/examples/gno.land/r/<your address>/imprest" && gno test .

# the web app
cd web
npm ci
NEXT_PUBLIC_DEPLOYER=<your address> npm run dev
npx playwright test        # five devices, normal and reduced motion
```

To deploy the realm, open `/deploy` in the app with Adena connected. It uploads `gno/r/imprest` (tests left out) under your own address.

## Tracking

[progress.md](progress.md) · [milestone.md](milestone.md) · [proof.md](proof.md) · [evidence.md](evidence.md) · [FINDINGS.md](FINDINGS.md) · [DESIGN.md](DESIGN.md)

## Licence

[MIT](LICENSE), by 0xkinno.
