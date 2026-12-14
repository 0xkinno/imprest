# SUBMISSION_DORAHACKS.md

Copy each field into the DoraHacks BUIDL form for Gnome Tavern. Angle-bracket fields are filled the moment the link exists.

## BUIDL name
Imprest

## Logo
`docs/img/logo.png` (the cash tin mark from the site's navbar)

## One-line intro
Petty cash your staff can spend but can never overspend. The money stays in your wallet until they pay.

## Details (markdown; the first two lines must stay first)

```
Mainnet deployment link: <https://gno.land/r/<deployer>/imprest>
Mainnet realm or package path: <gno.land/r/<deployer>/imprest>

Until the mainnet deploy is approved, the live realm is on Onyx:
Onyx deployment link: <https://onyx.testnets.gno.land/r/<deployer>/imprest>
Onyx realm path: <gno.land/r/<deployer>/imprest> (mainnet follows with the same key and the same path)

## What it is
Imprest gives each member of staff a card with a daily float. A card is a Gno session key: the chain itself caps what it can spend per day (fees included), ends it on a set date, and lets it call only the Imprest realm. On top, the realm only pays the owner's listed suppliers, each under its own ceiling, and every payment says what it was for and carries a receipt fingerprint. Anything outside those rules becomes a request the owner approves or declines in one signature. The money never leaves the owner's wallet until a supplier is paid.

## Who it is for
Small businesses that hand out petty cash every morning and count it every night. Staff need no wallet and no GNOT: they open a link on their phone.

## Try it in two minutes
1. Open the break page: <app>/break. The card's key is published. Press "Spend more than today's float" and watch the chain refuse it, with its transaction.
2. Open a live book on gnoweb: <gnoweb book link>.
3. With Adena on Onyx: open <app>/book, open a book, list a supplier, issue yourself a card and pay from your phone.

## Built with
Gno session keys (MsgCreateSession with AllowPaths, SpendLimit, SpendPeriod and ExpiresAt; runtime.GetSessionInfo() in the realm), gnoweb Render views, Adena, Next.js on Vercel.
```

## Links
- GitHub: https://github.com/0xkinno/imprest
- Live app: <vercel URL>
- Demo video: <video URL>
- Onyx realm: <gnoweb URL>
- Mainnet realm: <gnoweb URL>

## Team
0xkinno
