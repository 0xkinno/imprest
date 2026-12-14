# DESIGN.md

## The brief the interface is held to

> Imprest looks like a well-made ledger book on a magazine page, not a crypto dashboard. Background: paper grey-white `#ecebe6` with a faint SVG grain and two soft radial glows. Ink: deep navy `#141d31` for text; light navy `#34507f` for links and secondary text; brass `#b08a3e` for accents only, never for text. Hairlines `#cfccc2`. Electric neon glow is used sparingly: a thin cyan-to-navy glow on card hover and on the float bar when a payment lands, nothing else. Type: Instrument Serif for headlines and big numbers, Geist for interface, Geist Mono for addresses and hashes. Never Inter. Hero: an SVG still life in perspective (a petty cash tin, a receipt curling off a spike, a stamped card, a market basket), built in five layers that drift with scroll and tilt with the pointer, placed in its own grid column so it never sits under the headline. Navbar: a square-cornered capsule floating at the top, wordmark left, three links, "Connect wallet" right; once connected it shows the short address and a power icon that disconnects. Cards: hairline border, tilt on pointer, glow on hover, reduced-motion safe. Landing scrolls through five sections, then a clear button into the app. Motion with Framer Motion only; every animation respects prefers-reduced-motion. Numbers are large serif figures with a small mono caption saying where they came from ("read from gnoland-1, block 2,301,442"). The staff card page is phone-first: one column, thumb-reachable pay button, amount in 48px serif. No charts library; the float bar and the day sheet are drawn in SVG. Everything original: no layout, wording or asset copied from any reference.

Accessibility: ink on paper is 14.1:1, light navy on paper 6.8:1, captions 4.7:1. Focus rings are visible on every control. Every button has a text label. The pay button works from the keyboard. Brass is never used for text; where a brass tone has to be read, the darker `brass-ink` (5.6:1) is used.

## How the brief maps to the code

| Brief | Where |
|---|---|
| Paper, ink, light navy, brass, hairlines, grain and glows | `web/app/globals.css` (theme tokens and `body::before` grain) |
| Instrument Serif, Geist, Geist Mono; never Inter | `web/app/layout.tsx` (next/font) |
| Still life in five layers (plane, receipt spike, cash tin, basket, staff card), own grid column | `web/components/HeroStage.tsx` |
| Square capsule navbar with wallet state | `web/components/CapsuleNav.tsx`, `AppNav.tsx` |
| Tilt cards with hairline border and hover glow | `web/components/TiltCard.tsx` |
| Float bar with a cyan-to-navy glow when a payment lands | `FloatBar` in `web/components/ui.tsx` |
| Day sheet drawn in SVG, no charts library | `web/components/DaySheet.tsx` |
| Big serif figures with a mono caption saying where they came from | `Figure` in `ui.tsx`, used by `LiveTotals` |
| Phone-first card page, 48px serif amount, pay button pinned in the thumb zone | `web/app/card/[id]/page.tsx` |
| Reduced motion everywhere | the `prefers-reduced-motion` block in `globals.css` and `useReducedMotion` in every animated component |

## The people in the story

Ngozi (the owner, a caterer) and Tunde (her staff member at the 6 AM market) are illustrative characters. They make the product easy to picture; they are not real people and no real business is described. The README tells their story without that label on purpose, and this file is where the label lives.

## Checked by tests

`web/tests/hero-layout.spec.ts` and `web/tests/pages.spec.ts` run on five screens (iPhone 15 at 390x844, Pixel 7 at 412x915, iPad Mini at 768x1024, 1366x768 and 1920x1080), each with normal and reduced motion: no sideways scroll, the headline never overlaps the still life, the navbar is on screen, no console errors, and the pay button sits in the lowest 40% of a phone screen.
