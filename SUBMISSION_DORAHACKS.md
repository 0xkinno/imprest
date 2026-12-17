# SUBMISSION_DORAHACKS.md

Paste-ready text for the Gnome Tavern BUIDL on DoraHacks.

Filled for the deploy address g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu. The realm path is the same on Onyx and mainnet, so at the mainnet update only the two opening lines change to the gno.land links shown at the end of this file.

## BUIDL name
Imprest

## Logo
`docs/img/logo.png` in the repo (the cash tin mark from the site's navbar), 512 x 512.

## One-line intro
Petty cash your staff can spend but can never overspend. The money stays in your wallet until they pay.

## Details (markdown)

```
Deployment link (Onyx): https://onyx.testnets.gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest
Realm path: gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest (mainnet follows from the same key, at the same path)

## What it is
Imprest gives each member of staff a card with a daily float. A card is a Gno session key: the chain itself caps what it can spend per day (fees included), ends it on a set date, and lets it call only the Imprest realm. On top, the realm pays only the owner's listed suppliers, each under its own ceiling, and every payment says what it was for and carries a receipt fingerprint. Anything outside those rules becomes a request the owner approves or declines in one signature. The money never leaves the owner's wallet until a supplier is paid.

## Who it is for
Small businesses that hand out petty cash every morning and count it every night. The ACFE's 2026 Report to the Nations found that organisations with fewer than 100 employees had the highest median fraud loss, USD 126,000 per case, and that theft of cash on hand and expense reimbursement schemes are far more common there than in larger organisations. Staff need no wallet and no GNOT: they open a link on their phone.

## Try it in two minutes
1. Open the break page: https://imprest-lyart.vercel.app/break. The card's key is published on the page. Press "Spend more than today's float" and watch the chain refuse it, with its transaction.
2. Read the realm's own rules on gnoweb: https://onyx.testnets.gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:rules
3. With Adena on Onyx: open https://imprest-lyart.vercel.app/book, open a book, list a supplier, issue yourself a card and pay from your phone.
4. On mainnet: the first real book, Kinnoski's Kitchen, was set up in one signature with four messages (open the book, list the supplier, create the card's session, register the card): https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:book/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu
5. The first mainnet card payment: Tunde's card paid Mama Bisi 0.01 GNOT for "peppers for the kitchen" at block 2,344,720, signed on the phone by the card key alone. The chain counted the payment, the fee and the storage deposit against the card's daily float to the unit.

## How the two locks work
- The chain's lock: MsgCreateSession sets AllowPaths to this realm only, SpendLimit per SpendPeriod of one day, and ExpiresAt. Gno checks these before Imprest runs, and an over-limit payment is refused before any fee is charged.
- The book's lock: the realm reads runtime.GetSessionInfo() to know which card is signing, then checks the supplier list, the supplier's ceiling and the purpose. A card can pay and ask; it can never change the book.

## Built with
Gno session keys (MsgCreateSession, runtime.GetSessionInfo), gnoweb Render views with ready-to-sign owner actions, chain events, Adena, Next.js on Vercel. 47 realm tests (19 unit tests and 28 filetests, one of which replays the mainnet setup and must store exactly the 10,642 bytes gnoland-1 charged) and Playwright checks on five screen sizes run in CI.
```

## Links
- GitHub: https://github.com/0xkinno/imprest
- Live app: https://imprest-lyart.vercel.app
- Mainnet realm: https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest
- Mainnet deploy transaction: 80e038586cbb1db3bc6981907044cd4036efa7c0b1b14b404ac05b1a9b52a53a
- First mainnet book: https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest:book/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu
- Mainnet book setup transaction (four messages, one signature): https://gnoscan.io/transactions/details?chainId=gnoland-1&txhash=918d975b086dc747f80ab43103a35687453643ac3277792ef9d2fa961dc7546c
- First mainnet card payment (0.01 GNOT, signed by the card key, no wallet popup): https://gnoscan.io/transactions/details?chainId=gnoland-1&txhash=bef738e5ac4ce68eb952a70ce73b5a20b70160d6b1ac2fcf3118b86dd170cc42
- Onyx realm: https://onyx.testnets.gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest
- Demo video: https://youtu.be/ZUYA1ZmZWIw

## Team
0xkinno

## At the mainnet update (before 2026-12-18 01:00 UTC)
Replace the two opening lines of Details with:

```
Mainnet deployment link: https://gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest
Mainnet realm or package path: gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest
```

and add the Onyx link as a third line.
