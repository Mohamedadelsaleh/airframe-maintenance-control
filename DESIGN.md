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

Two designed themes, not one flipped. Tokens live in `src/app/globals.css` and nowhere else.

| Role | Light | Dark |
|---|---|---|
| Background | `#F1F7F4` | `#0B0F0D` |
| Surface | `#FAFEFB` | `#141816` |
| Elevated | `#FFFFFF` | `#1D221F` |
| Text | `#19201C` | `#EBF2EE` |
| Muted | `#5E6561` | `#99A19C` |
| Accent | `#677000` | `#9CA742` |
| Label on accent | `#FFFFFF` | `#0B0C0E` |
| Border | `#D5DBD7` | `#2E3330` |
| Border strong | `#878D89` | `#5D625F` |
| Rule | `#E6EBE8` | `#232624` |

Status colours carry meaning and are never the only signal: every chip also carries a word.

## Composition

The previous build was a card beside a table: the arrangement four of the last five apps already had. This one is a band of four figures over a single full-width board, no side rail and no cards. The defects for a tail sit in the row that names the tail, so the page answers "what is wrong with this aircraft" without a second column to cross-read.

## Interaction

- Tabs sit left in the header, the theme toggle right, on the same line. The toggle is a labelled button that reads Light or Dark.
- A tab becomes active on click and shows a spinner in the tab while the route loads; the route itself renders a skeleton from `loading.tsx`. Nothing waits silently.
- Rows rise 6px as they settle, 40ms apart. No motion that moves information while it is being read.
