# JUDGE_TASTE.md: what the Gno.land core team rewards (R9, from organiser material only)

Sources: the Gnome Tavern rules on DoraHacks (as pasted by Kinnoski on 2026-12-14), the gno.land homepage, moul's home realm (`gno.land/r/moul/home`), Jae Kwon's MANIFESTO in the gno repo, and the gno repo docs at the mainnet release v1.8.1. No competitor material is used here, so this file may be committed.

## 1. The rubric, word for word, and what each phrase asks of Imprest

| Axis | Their words | What we show |
|---|---|---|
| Technical quality 40% | "correct, clear code that works as described in the deployment" | The deployment is mainnet. Every claim in the README links to a transaction or a gnoweb page. The realm is small and readable. Refusals are tested. |
| User appeal 20% | "something people would want to use or share, with a clear and polished experience" | A daily task with real money. Staff open a link; no wallet, no GNOT. The owner sees one clean sheet a day. |
| Creativity 20% | "an original idea, or a fresh take on what can be built on Gno.land" | Session keys used as an imprest float held by a person. |
| Docs and demo 20% | "a clear README and a demo that clearly shows what the product does" | README in the V5 order, a two-minute Explore path, a video where a real payment and a real refusal happen on screen. |

Judges are Gno.land core team members. They will read the source. They know session keys better than anyone, so every claim about them must match the chain's behaviour exactly.

## 2. What the core team says it values

1. **"gno.land is launched. The interesting part is no longer the chain, it is what is running on it."** (moul). Ship a thing people use, not more plumbing.
2. **The contract's own `Render` is a front end.** moul's home realm and the homepage treat gnoweb as the app. Imprest's ledger, cards and suppliers must read well in gnoweb with no website at all, and the website must link to the gnoweb page for every view.
3. **"Transparent and timeless code", the "GitHub" of the ecosystem.** Source on chain is a feature. Imprest says to the owner and to suppliers: read the rules of this card yourself at `$source`.
4. **Composability by importing realms, gnoweb as "a browser within a browser", deterministic behaviour** (Jae's manifesto). Keep functions deterministic, readable from `vm/qeval`, and callable from `$help`.
5. **Session onboarding without a master key on the phone.** This is the direction of the core team's own mobile work. Imprest applies exactly that idea to a staff phone.
6. **"Build with AI, using gnomcp."** Fine to use, but AI models still write old Gno (`import "std"`, old avl paths). Judges will spot it instantly. Every file must use the current `chain`, `chain/runtime`, `chain/banker` packages and `cur realm` signatures.

## 3. Hard rules that cost the prize if missed

- Live on Onyx (onyx-1) and on mainnet (gnoland-1) by 2026-12-18 01:00 UTC.
- A genuine realm or package, public repo, README, demo video, short description.
- DoraHacks Details must start with:
  `Mainnet deployment link: [gnoweb URL]` and `Mainnet realm or package path: [gno.land/r/...]`.
- No "Gno" prefix in the name, no official-looking branding.
- Free mainnet GNOT (second and last batch) goes to builds that pass GPAS and initial screening by 2026-12-16 01:00 UTC, sent by 13:00 UTC, to the same key that deployed on Onyx. Screening uses the rubric, so the Onyx build must already look decent.

## 4. Retention (up to 3x the prize at months 3 and 6)

Live on mainnet with a monthly release; 50 then 100 unique addresses; 500 then 1500 transactions calling the realm directly; 20 then 50 monthly active users; adoption by another project; 200 then 500 followers; two public updates a month.

Imprest fits this well: every staff payment is a direct realm call; every owner, card and supplier is an address; daily use makes monthly active users natural. Adoption path: publish the float rules as a small `/p/` package later (not in this sprint, to avoid an extra approval wait).

## 5. What they will dislike

- Claims the chain does not back ("secure", "trustless", "first ever").
- Admin backdoors, `OriginCaller` admin in `init`, unobserved sends, balance-minus-escrow deposit maths.
- Read-only demos and outcomes that never happen on screen.
- Version clutter (v1, v2, v6 realms all live). Ship one realm path; if a fix needs a new path, say why in FINDINGS.md.
