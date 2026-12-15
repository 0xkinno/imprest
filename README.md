# Imprest

[![Live app](https://img.shields.io/badge/live_app-imprest--lyart.vercel.app-34507f?style=flat-square)](https://imprest-lyart.vercel.app)
[![CI](https://github.com/0xkinno/imprest/actions/workflows/ci.yml/badge.svg)](https://github.com/0xkinno/imprest/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-141d31?style=flat-square)](LICENSE)

**Petty cash your staff can spend but can never overspend. The money stays in your wallet until they pay.**

![The Imprest landing page](docs/img/banner.png)

Ngozi runs a catering kitchen, and at six every morning Tunde is at the market buying peppers, meat and gas with cash she counted out the night before. With Imprest, Tunde carries a card on his phone instead of an envelope: it can spend 5 GNOT today, only with the sellers Ngozi listed, and not a coin more. Every payment leaves her wallet at the moment he pays, says what it was for, and is on her evening sheet before he is back in the kitchen.

## Product links

| | |
|---|---|
| Live app | [imprest-lyart.vercel.app](https://imprest-lyart.vercel.app) |
| Mainnet realm on gnoweb | follows the Onyx deploy, same key and path |
| Mainnet realm path | `gno.land/r/<deploy address>/imprest` |
| Onyx realm | goes live with the Onyx deploy |
| Demo video | recorded on mainnet |
| DoraHacks | Gnome Tavern BUIDL |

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

## Explore in 2 minutes

No wallet needed:

1. Open the realm's rules page on gnoweb (`…/imprest:rules`). Every refusal is listed with the lock that enforces it.
2. Open the app's **Try to break it** page. A live card is there with its private key published on the page.
3. Press **Spend more than today's float**. The chain refuses it before any fee is charged, and the page shows the transaction.
4. Press **Add yourself as a supplier from the card**. This time the book refuses it: a card cannot change the book.
5. Open the demo book on gnoweb and see today's payments, each with its purpose and receipt fingerprint.

With Adena on Onyx (test GNOT from the faucet):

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

Every figure here comes from [proof.md](proof.md), where each line carries its transaction or gnoweb link. The table fills in as payments land on mainnet.

| Measure | Value | Read from |
|---|---|---|
| Card payments on mainnet | none yet | proof.md |
| People outside the builder using a card | none yet | proof.md |
| Supplier addresses paid | none yet | proof.md |
| Break attempts refused | none yet | proof.md |

## What Imprest does not do yet

- Money is GNOT, paid to a supplier's g1 address. It is not naira or dollars, and Imprest does not pretend otherwise.
- The receipt photo stays on the phone; only its SHA-256 fingerprint goes on chain. Imprest proves a receipt existed, not what it says.
- One book per owner address, up to 64 suppliers, 64 cards and 32 open requests.
- A card key lives in one phone's browser storage. A lost phone means the owner retires the card and issues a new one.

## Run it yourself

```bash
# the realm (gno v1.8.1, from a gno checkout's examples workspace)
cp -r gno/r/imprest "$GNOROOT/examples/gno.land/r/<your address>/imprest"
cd "$GNOROOT/examples/gno.land/r/<your address>/imprest" && gno test .

# the web app
cd web
npm ci
NEXT_PUBLIC_DEPLOYER=<your address> npm run dev
npx playwright test        # five screens, normal and reduced motion
```

To deploy the realm, open `/deploy` in the app with Adena connected. It uploads `gno/r/imprest` (tests left out) under your own address.

## Tracking

[TASK.md](TASK.md) · [progress.md](progress.md) · [milestone.md](milestone.md) · [proof.md](proof.md) · [evidence.md](evidence.md) · [FINDINGS.md](FINDINGS.md) · [DESIGN.md](DESIGN.md)

## Licence

[MIT](LICENSE), by 0xkinno.
