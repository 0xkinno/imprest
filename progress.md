# progress.md

A dated log of what was done and what was decided. Times are UTC.

## 2026-12-14

- 21:17 Repo set up under 0xkinno. Authorship gate in CI and as a local commit hook. `reference/` ignored.
- 21:26 Realm pushed, written in current Gno (`chain`, `chain/runtime`, `chain/banker`, `cur realm` first in every callable function). 12 tests pass; lint clean.
- Phone signer written in TypeScript and verified offline by tm2's own Go types (FINDINGS.md F1).
- 21:45 Web app pushed: landing, owner book, phone card, break page, tour and deploy page. Typecheck and production build pass. CI added: gno v1.8.1 tests and lint, typecheck, build, Playwright on Chromium on five screens.
- 21:50 evidence.md (ACFE 2026 figures checked against the PDF), FINDINGS.md, DESIGN.md, BEAT.md, JUDGE_TASTE.md, LICENSE.

### Decisions

- **Chain actions go through the browser.** The build machine cannot reach the Gno RPCs, so the realm is deployed from `/deploy` with Adena, and every owner action is an Adena signature. This replaces the gnokey steps in the original plan; nothing about the chain side changes.
- **RPC fallback.** The web app calls the node directly and falls back to a stateless proxy route (`/api/rpc/[net]`) only when the browser refuses the direct call.
- **The card code is the phone's compressed public key** (66 hex characters). The owner never sees a private key; the phone never sees the owner's.
- **Card link is `/card/<owner address>?net=`.** The phone makes its key on first visit and shows its code as text and QR until the owner issues the card.
- **Break page card.** A demo card whose private key is published on `/break`, on a book whose suppliers are the owner's own addresses, with a small daily float. Its worst case is a small float spent on gas per day.
- **Vercel root directory is `web`.** The committed `web/lib/realm-files.json` lets the deploy page work even when the build cannot see `gno/`.
- 22:05 Web app live on Vercel at https://imprest-lyart.vercel.app (project linked to this repo, root `web`, deploys from main). CI green: 85 device checks pass on five screens in both motion modes, realm tests and lint pass. README images taken in CI from the real pages (banner, logo, four screens); the four screens use the test fixture book and are retaken against the live Onyx book once the realm is deployed.
- 22:15 Asked Kinnoski to deploy from https://imprest-lyart.vercel.app/deploy with Adena on Onyx and send the address. Video shot list written for him (kept outside the repo).
- 2026-12-15 03:15 SUBMISSION_DORAHACKS.md made paste-ready: one gap, G1ADDRESS, for the deploy address; live app links filled; mainnet swap lines at the end.
- 2026-12-15 05:20 CI: pushes to main no longer cancel each other's runs; only pull request runs are replaced by newer ones.
- 05:25 UI redesign pushed: a three.js Gno.land market island in the hero (the card pays the listed stalls and is turned back at the unlisted one), Fraunces with IBM Plex, paper, ink, brass and navy, a live card record, an example day sheet, a night section on the two locks, a footer, and a day and night switch.
- 05:50 README screens are now four equal 1920 by 1080 images in a 2x2 grid (book, phone card, break page, tour), with the landing only as the banner. README deepened: a day with Imprest, why Gno.land, the realm's calls and views, failure cases, tests and a repository map. Inner pages gained a page seal, header figures on the book, a smoother float bar, styled form controls and a fuller tour grid.
- 2026-12-15 08:30 Realm: gnoweb pages now carry ready-to-sign owner links (list, remove, retire, approve with the exact amount, approve and list, decline); six more tests (18). Deploy address g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu filled into SUBMISSION_DORAHACKS.md; realm not yet on Onyx.
- 2026-12-15 10:05 M1 part one: Kinnoski deployed the realm on Onyx at gno.land/r/g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu/imprest from the deploy page; gnoweb renders it with the owner links. Vercel NEXT_PUBLIC_DEPLOYER set to that address. Next: first book, demo card, DoraHacks submission.
