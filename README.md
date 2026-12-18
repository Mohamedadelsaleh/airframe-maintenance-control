# Airframe — maintenance control

Airframe is a web application for the people who keep a small regional fleet legally airworthy: the planner who decides what flies tomorrow, the engineer who fixes what is broken, and the certifying staff member whose signature puts an aircraft back into service.

It answers three questions on one screen: which aircraft are fit to fly, what is wrong with each one, and how close each is to its next scheduled check.

**Live:** https://airframe-maintenance-control.vercel.app
**Board:** https://github.com/users/Mohamedadelsaleh/projects/3

---

## What it does today

**Fleet board (home).** Four aircraft with airframe hours, type, the date of the next A-check and a state of serviceable, in check, or on ground. Four figures sit above the table: aircraft on the certificate, open defects, aircraft on ground, and the next A-check due. Every column sorts, so the planner can order the fleet by hours, by the next check, or by how many defects a tail is carrying.

**Defect register.** Every defect raised on the certificate, newest first, filterable by severity from A (grounding) to D (monitor). Severity A is the only thing on the screen allowed to use the accent colour, because it is the only thing that means an aircraft cannot fly.

**One aircraft.** A page per tail: its defects, a form to raise a new one, the hours remaining to the next A-check in both hours and days, a form to log hours and cycles, and the last eight tech-log entries.

### Status, 18 December 2026

The interface is finished and live, and the data layer behind it is real. MongoDB Atlas holds the records, a database user scoped to read and write one database does the work, the connection string is set for both Production and Preview, and a write made through the app's own form survives a reload. The four aircraft and four defects you see were created by the app's own `ensureSeed` on first read, not typed into a fixture that the app bypasses.

---

## What it is built with, and why

| Choice | Why it is here |
|---|---|
| **Next.js 16 (App Router)** | Server components read the fleet on the server, so the first paint already contains the data. Server actions handle the two writes without a hand-written API layer. |
| **React 19 + TypeScript (strict)** | Types are what make a maintenance record safe to change: a defect's severity is a union of four letters, not a string. |
| **MongoDB (official driver)** | The records are documents with optional fields (a deferral date that exists on one defect and not another), which is what a document store is for. |
| **Tailwind CSS 4** | The design tokens are CSS variables; Tailwind turns them into utilities. Nothing is styled by hand-rolled class names. |
| **shadcn/ui, copied into the repo** | Components are source we own, not a dependency we inherit. Seven primitives (button, badge, table, card, input, select, skeleton) carry every state: hover, focus, disabled, empty, loading. |
| **TanStack Table** | Real column definitions and sorting, so the board behaves like a register and not like a screenshot of one. |
| **Source Serif 4 + Instrument Sans** | A serif for headings and a grotesque for data, chosen against a register of what the other projects already use, and proven at 12px before use. |
| **Vercel, free tier** | Preview deployment per pull request, production on merge to `main`. No server to maintain, no bill. |

No component library look is inherited: the palette, the radius, the density and the two typefaces are set as CSS variables in one file, so the next project can share the machinery and look nothing like this one.

---

## What was hard

**Numbers that lie at small sizes.** A high-contrast display serif drew a 4 whose diagonal thinned to a hairline at 21px, and it read as a 1 in a price. That produced a gate: every face is rendered at 12, 16, 21, 30 and 72px, in two weights, in real strings like `1,084.50` and `08:30`, on both grounds, and inspected at 1x before it is allowed into the product. Instrument Sans passed; the proof sheet is in the repo's design record.

**A palette that was wrong in a way that is easy to miss.** The first version used a tinted green ground with an olive accent. It was rejected on sight: it hurt the eye. The reason is measurable. A tinted ground spends the whole 60% of a 60-30-10 composition on a colour, which leaves nothing for meaning, so every element competes. The rebuild uses an untinted near-neutral ground, one structural grey, and a single grounding red used only for AOG, severity A and the active tab. Every pairing was measured, not eyeballed: body text is 16.3:1 on the light ground and 15.6:1 on the dark one.

**Getting a real database behind it.** An Atlas project, a free M0 cluster, a database user scoped to read and write one database, network access, and a connection string set separately for Production and Preview. The application code was the easy part; the work was the console, and one step of it gave no error message at all. The lesson is that a missing environment variable does not fail loudly here, because the app is built to fall back to a seed, so the only way to know the database is live is to write through the form and reload the page. That check is now part of shipping.

**The phone layout that broke silently.** The mobile bar was rendered inside the flex row that also held the content, so on a 390px viewport the page was pushed off-screen and the figures collapsed into slivers. It built cleanly and looked fine on a desktop screenshot. It was caught by rendering at phone width and looking at the pixels, which is now part of the check before anything ships.

---

## The numbers

Measured on the production deployment, 18 December 2026.

- HTML per page: **38 KB** home, **37 KB** register, **43 KB** aircraft page.
- JavaScript: **676 KB** uncompressed across all chunks; CSS: **29 KB**.
- Contrast: body text **16.3:1** light and **15.6:1** dark; muted text 6.0:1 and 7.1:1; the red as text 5.6:1 and 6.4:1.
- **6** sortable columns on the board; **3** routes plus a not-found page; **7** owned UI components.
- Seed data: **4** aircraft, **4** defects, three aircraft types, created by the app on first read.
- Proof that writes persist: G-OLNT reads **18,423.9** hours on the live site against **18,422.4** in the seed, from a tech-log entry made through the form.

---

## Running it locally

```bash
npm install
npm run dev      # http://localhost:3000
```

Optional: set `MONGODB_URI` (and `MONGODB_DB`, default `airframe`) to read and write a real database. Without it the app runs on the seed file and says so.

```bash
npm run build    # production build, TypeScript checked
```

---

## Deploying

Vercel builds every pull request as a preview and deploys `main` to production on merge. Two environment variables are needed in both Production and Preview: `MONGODB_URI` and `MONGODB_DB`.

If a deployment has to be started by hand: **Deployments, then the "..." menu at the top right, then Create Deployment, then branch `main`**, which resolves as Production. The row-level **Redeploy** button fails silently on this project, with no error and no deployment, so do not spend an hour on it.

## How the work is run

Every change is a ticket on the board with acceptance criteria written before the code, built on its own branch, and promoted `feature → develop → staging → main` through pull requests, each carrying a review note. `TICKETS.md` in the repo mirrors the queue, and `DESIGN.md` records the type, colour and composition decisions with the measurements behind them.

The queue itself lives in section 30.2 of the Web Development Plan, and the next week's increment is written into it before the current week closes.

---

## Where it is going

Next: connect the database so writes persist, then accounts and roles (planner, engineer, certifying staff), work orders, certifying sign-off with an append-only audit trail, MEL deferrals with computed expiry, parts and stock against work orders, and reliability per tail and per component.

The order is deliberate. A maintenance system is genuinely multi-role, and a signed release with an audit trail that survives an argument about who released an aircraft is the part that proves the engineering.
