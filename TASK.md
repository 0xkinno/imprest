# TASK.md: Imprest

Each box is ticked the moment it is done, with its evidence after it (`-> evidence.md#...`, `-> proof.md#...`, a transaction hash or a URL). A change to this list is logged in progress.md.

## Phase 0: setup
- [x] Repo `imprest` created under 0xkinno -> https://github.com/0xkinno/imprest
- [x] `git config user.name` / `user.email` checked as 0xkinno -> every commit in `git log`
- [x] First commit: `.gitignore` and `.github/workflows/no-claude-attribution.yml` -> commit 1511109
- [x] Local `commit-msg` hook rejecting assistant attribution -> `.githooks/commit-msg`
- [x] `reference/` kept out of the build (gitignored)
- [x] Tracking files: evidence.md, progress.md, milestone.md, proof.md, BEAT.md (anonymised), JUDGE_TASTE.md, DESIGN.md, FINDINGS.md, SUBMISSION_DORAHACKS.md
- [x] Chain tooling: replaced by the browser route (deploy page plus Adena), see progress.md 2026-12-14

## Phase 1: prove the card on Onyx (blocking)
- [ ] Realm deployed on Onyx and approved
- [ ] Card created from the owner page in Adena (`create_session` plus `RegisterCard`)
- [ ] Card payment from a phone succeeds
- [ ] Break attempts refused and logged: overspend, other realm, card changing the book, after retire
- [x] Browser signer with `session_addr` set verified by tm2's own code, offline -> FINDINGS.md#f1
- [ ] Browser signer pays through the card on Onyx
- [ ] FINDINGS.md updated with the Onyx results

## Phase 2: realm
- [x] imprest.gno, owner.gno, card.gno, money.gno, read.gno, render.gno, checks.gno written -> `gno/r/imprest`
- [x] Tests: refusals, a full day, card bookkeeping -> `imprest_test.gno`, 12 tests
- [x] `gno test` green -> CI job "realm tests"
- [ ] Deployed to Onyx, approved by GPAS
- [ ] Full day run on Onyx, hashes in proof.md

## Phase 3: first milestone (before 2026-12-16 01:00 UTC)
- [x] Web: landing, /book (connect, open book, list supplier, issue card), /card/[id] (pay, ask) -> `web/app`
- [x] Deployed on Vercel: https://imprest-lyart.vercel.app (project linked to this repo, root `web`, deploys from main)
- [ ] README in final structure with Onyx links and real screenshots
- [x] SUBMISSION_DORAHACKS.md ready (links filled at deploy)
- [ ] BUIDL submitted on DoraHacks
- [ ] milestone.md: M1

## Phase 4: mainnet and real use
- [ ] Mainnet GNOT on the deploy key
- [ ] GNOT transfer check done (`restricted_denoms`)
- [ ] Realm deployed on gnoland-1 with the same key; approved by GPAS
- [ ] DoraHacks Details opens with the two mainnet lines
- [ ] 8+ outside people, 4+ supplier addresses, 30+ card payments on mainnet (proof.md)
- [ ] 20+ break attempts refused on mainnet, each with hash (proof.md)
- [ ] milestone.md: M2 and M3

## Phase 5: product polish
- [x] /book: day sheet, float per card read from the chain's session account, approve and decline -> `web/app/book/page.tsx`
- [x] /card: float bar, receipt fingerprint in the browser, plain-language refusals, ask the owner -> `web/app/card/[id]/page.tsx`
- [ ] /break page live on mainnet (built: `web/app/break/page.tsx`)
- [x] /explore two-minute path -> `web/app/explore/page.tsx`
- [x] Every view links to its gnoweb page
- [x] Render views: home, book, day, card, requests, rules -> `gno/r/imprest/render.gno`
- [x] DESIGN.md brief followed -> DESIGN.md

## Phase 6: tests, docs, video
- [x] Playwright: 5 screens x normal and reduced motion, all green (CI run 49402441759, 85 passed)
- [x] CI green (gno test, typecheck, build, Playwright): run 49402441759
- [ ] README complete; every number traced to proof.md; banned words clean; five-second test passed
- [x] evidence.md: ACFE figures checked against the source PDF -> evidence.md#e1
- [ ] Video recorded, real mainnet payment and refusal on screen
- [ ] Final greps: no other entries named, no banned words, no assistant attribution
- [ ] Final DoraHacks update before 2026-12-18 01:00 UTC
- [ ] milestone.md: M4
