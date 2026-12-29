# Airframe — design record

Written 17 December 2026, after his review of the live site. The rules this file follows are section 31 of the Web Development Plan and section 11 of DESIGN-SYSTEM.md.

## Archetype

Data-heavy operations console. The screens are dense tables of state: tails, hours, defects, due dates. The product's job is to be read accurately at speed, not admired.

## Type

- Display: **Source Serif 4**, 400 and 700. Headings only.
- Text and UI: **Instrument Sans**, 400, 500 and 600. Tables, labels, figures.
- Figures are tabular everywhere (`font-variant-numeric: tabular-nums`). No display face sets a table number.

Chosen against the used register: Geist and Geist Mono (the dashboard pairing), IBM Plex (Kestrel), Space Grotesk (Mercator), Archivo (Raseef, Side A), Bricolage and Inter (Mise), Fraunces (Clinic), Poppins (Evently), Bitter and Public Sans (Vitrine) are all taken. Source Serif 4 and Instrument Sans were both unused.

Numeral gate: Source Serif 4 passed in section 20.3. Instrument Sans is not in that table, so it is gated here before the face ships: both faces rendered on the preview build at 12, 16, 21, 30 and 72px, weights 400 and 700, in `1,084.50`, `14 Mar 2027`, `08:30`, `3 of 8`, `24 items`, on the light and the dark ground, inspected at 1x. The proof sheet is `numeral-gate-airframe.png` beside this record. A face that has not been through the gate is not used, whatever the specimen looks like.

## Colour

60-30-10, the rule he set and the reason the first palette was rejected on 17 December: a tinted ground spends the whole 60% on a colour and leaves nothing to carry meaning.

- **60% ground**, near-neutral and untinted: `#F4F5F6` light, `#121415` dark. A paper white and a deep charcoal, chosen for a desk-side console read.
- **30% structural**, neutral-leaning, for bands, rules and table furniture: band `#ECEEF0`, rule `#DDE0E3`, border strong `#7E8489` light; band `#222627`, rule `#2A2E30`, border strong `#6B7175` dark.
- **10% accent**, one colour drawn from the domain: the grounding red, `#B3341F` light and `#F0715C` dark, on which the label is `#FFFFFF` and `#141516`. It appears in exactly four places: AOG, severity A, an A-check that is past its date, and the active nav item. Explanatory copy is never in it: a sentence that says why a control is unavailable is guidance, not a grounding, and belongs in muted text while the disabled control carries the state. The first three say the same thing, that something is wrong with an aircraft right now; the nav item carries the accent as a 2px left rule and a label, never as a filled block, so the loudest red on a screen is always a grounding and never the page you are already on. Everything in a normal state stays neutral, so red never becomes decoration. The overdue state was added on 26 December 2026 with ticket #86: a past due date is a state, not a negative number, and it needed the one colour that already means "wrong now".

Tokens live in `src/app/globals.css` and nowhere else. Two themes, designed separately, not one flipped.

Measured: light text 16.3:1, muted 6.0:1, accent as text 5.6:1, label on accent 6.1:1, border strong 3.5:1. Dark text 15.6:1, muted 7.1:1, accent as text 6.4:1, label on accent 6.3:1, border strong 3.7:1.

## Component base

shadcn/ui, themed through CSS variables so the machinery is shared and the identity is not. Primitives in `src/components/ui` are shadcn's own code, copied in: button, badge, table, card, input, select, skeleton. The fleet and defect tables are TanStack Data Tables with real column definitions, sorting on every column that can be sorted, and empty and loading states.

Per-project variables in `src/app/globals.css`: `--radius` (0.375rem here, a console, not a consumer app), the palette roles above, and the faces through `--font-sans` and `--font-serif`. A different project changes these variables and its block composition, not the components.

Layout is a shadcn dashboard block: a fixed sidebar with the depot mark and two sections, a page header with actions, a row of four KPI cards, then the board. On a phone the sidebar becomes a sheet behind a menu button, the KPI cards go two-up, and the tables scroll horizontally.

## Composition

The previous build was a card beside a table: the arrangement four of the last five apps already had. This one is a band of four figures over a single full-width board, no side rail and no cards. The defects for a tail sit in the row that names the tail, so the page answers "what is wrong with this aircraft" without a second column to cross-read.

## Interaction

- Tabs sit left in the header, the theme toggle right, on the same line. The toggle is a labelled button that reads Light or Dark.
- A tab becomes active on click and shows a spinner in the tab while the route loads; the route itself renders a skeleton from `loading.tsx`. Nothing waits silently.
- Rows rise 6px as they settle, 40ms apart. No motion that moves information while it is being read.
