# Airframe — maintenance control

Airframe is a web application for the people who keep a small regional fleet legally airworthy: the planner who decides what flies tomorrow, the engineer who fixes what is broken, and the certifying staff member whose signature puts an aircraft back into service.

It answers three questions on one screen: which aircraft are fit to fly, what is wrong with each one, and how close each is to its next scheduled check.

**Live:** https://airframe-maintenance-control.vercel.app
**Board:** https://github.com/users/Mohamedadelsaleh/projects/3

---

## What it does today

**Sign-in.** The app opens on a sign-in page, and nothing else is reachable without an account. Three demo accounts ship with it, one per role, all with the password `airframe-demo`: `planner@airframe.demo` (planner), `engineer@airframe.demo` (engineer), `certifying@airframe.demo` (certifying staff). The accounts are printed on the sign-in page because this is a public demo, not a private system.

**Fleet board (home).** Four aircraft with airframe hours, type, the date of the next A-check and a state of serviceable, in check, or on ground. Four figures sit above the table: aircraft on the certificate, open defects, aircraft on ground, and the next A-check due. Every column sorts, so the planner can order the fleet by hours, by the next check, or by how many defects a tail is carrying.

**Defect register.** Every defect raised on the certificate, newest first, filterable by severity from A (grounding) to D (monitor). Severity A is the only thing on the screen allowed to use the accent colour, because it is the only thing that means an aircraft cannot fly.

**One aircraft.** A page per tail: its defects, a form to raise a new one, the hours remaining to the next A-check in both hours and days, a form to log hours and cycles, and the last eight tech-log entries.

### Status, 21 December 2026

The interface is finished and live, the data layer behind it is real, and the app now has accounts, three roles and a name on every write. Sign-in and sign-out are enforced on the server: a signed-in browser is the only thing that reaches the fleet, and signing out revokes the session in the database, not only in the browser. MongoDB Atlas holds the records, a database user scoped to read and write one database does the work, and the connection string is set for both Production and Preview. Every visitor gets their own copy: the first read clones the four aircraft, four defects and four tech-log entries into that session's scope, and a write made through the app's own form survives a reload in that browser and nobody else sees it. The copy is created by the app's own `ensureSeed` on first read, not typed into a fixture that the app bypasses.

## The data model

One MongoDB database, five collections, and every maintenance document belongs to exactly one visitor.

- **`aircraft`, `defects`, `hourLogs`, `workOrders`** are the record. Each document carries an `owner` (the visitor's session id) and an `expiresAt`.
- **`counters`** holds one number per copy of the fleet, and it is what issues the next work order number.
- **`sessions`** holds one row per visitor: when the copy was made, when it expires, when the seed was cloned, and which account is signed in on it.
- **`users`** holds the three demo accounts: a scrypt hash (N=16384, r=8, p=1), a per-user salt, the parameters, a name and a role. No password is ever stored, logged or echoed.
- **Indexes** are created by the app on first use: a unique `owner + tail` on aircraft and `owner + ref` on defects, an `owner + at` index on the tech log, and a TTL index on `expiresAt` in all four collections.

A visit works like this. A proxy in front of the app reads the `af_session` cookie. If it is missing or its signature does not match, the proxy mints a random id, signs it with HMAC-SHA256 and sets it `httpOnly`, `SameSite=Lax`, `Secure` in production, valid for seven days. The signed value is also stamped on a request header so the very first render, before the browser has stored anything, already knows its scope. A value the client supplies is never trusted: the signature is checked on every request and the header is always overwritten.

The first read for a session clones the seeded fleet into that session's scope. The seeded dates are offsets from the day the copy is made rather than fixed calendar dates: two of the four tails sit past their A-check on purpose, so the overdue state has something to show, and every seeded date is re-anchored once a day, so a visitor in January still meets a plausible fleet instead of a museum piece. A past due date reads as `overdue by 10 days` in the accent colour, on the tail page, in the `Next A-check` column and in the KPI card; it is never a bare negative number, and a check due tomorrow reads `due tomorrow`, not `0 days`. Every read filters on `owner`, and every write stamps it. Both server actions derive the session themselves from the signed cookie, so the scope never comes from the form, and a write must also name a tail that exists inside that session, so a crafted form cannot reach another visitor's aircraft.

A work order is the job a defect becomes. It carries a number the server issues (WO-0001, and never the same number twice), the tail, the defect it came from when it came from one, the engineer it is assigned to, and a state. The states are open, in work, awaiting inspection and released, and a job moves one step at a time: the state it is leaving is part of the write, so two people tapping at the same moment cannot both move it. Who may move it is decided on the server, not by hiding a button: an engineer takes a job into work and sends it for inspection, a planner raises and assigns, and only certifying staff can release. A refused move comes back as a sentence on the page, which is the point of doing it on the server: the rule is visible rather than absent.

Releasing a job is a signature, not a click. Certifying staff open the release panel on the work order itself, say what happened to the defect it came from (rectified, or deferred under the MEL with the date the deferral runs out), type the licence they are releasing under, and tick the attestation. The server checks all of it and answers with a sentence when something is missing, so a refusal is never a control that does nothing.

That one act writes three records, because they are three facts: the work order released, the defect closed or deferred, and - only when that was the last open grounding defect on the aircraft - the tail returned to service. If another grounding defect is still open the aircraft stays on ground and the screen names it. The trail is append-only: one writer, no update and no delete path anywhere in the app, and a tail's history reads as one timeline of who did what, under which licence, and when.

Every screen says it in one line: "Demo data. Your changes are saved to a private copy tied to this browser session, and nobody else sees them."

Identity is a second signed cookie (`af_user`) carrying the account, its role and the time it was issued. The signature is checked on every request, and the session row must still name that account, which is what makes sign-out a real revocation rather than a deleted cookie. The server actions derive the actor from that cookie, never from the form.

Cleanup is the database's job. Every document carries `expiresAt`, each collection has a TTL index on it, and Mongo's TTL monitor sweeps about once a minute, so a session untouched for seven days deletes itself. Reading a session renews it, at most once a day, so the window slides while someone is using it. A session is thirteen small documents, roughly three kilobytes, so the ceiling sits far above any realistic demo traffic on the free 512 MB tier, and nothing accumulates.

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

**A public write with no gate behind it.** The first version of the aircraft page shipped its two forms as server actions that wrote straight into the shared records. Nothing in the action asked who was calling, so any visitor could raise a severity A defect on a tail and ground an aircraft for everyone who opened the link afterwards. Making the app read-only would have been the easy fix and the wrong one: a demo you cannot click is a screenshot.

The fix is a scope rather than a lock. Each visitor gets a signed session cookie and their own copy of the data, and the check lives inside the action, because a check in the component is decoration: a form posts to the action's own endpoint and never has to come from the page. Three parts were not obvious. The first request has no cookie yet, so the proxy has to hand the render its scope before the browser has stored anything. A first visit that arrives twice at once can clone twice, which a unique key per owner and tail makes impossible. And abandoned sessions would fill a free database, which a TTL index on every document settles. The proof is two browsers on the same tail: one grounded with a new defect and 1.4 hours logged, the other untouched.

**A role you cannot talk your way out of.** Hiding a button is not a permission. The form on the aircraft page posts to the action's own endpoint, so the guard has to live in the action: logging hours needs the engineer or planner role, raising a defect needs engineer or certifying, and a refusal is a refusal, not a silent success. The page still hides what a role cannot use and says which role you are signed in as, but that is courtesy, not security. The same lesson runs through sign-in: a failed attempt gives one message whether the email exists or not, and a missing account still costs a dummy hash so the answer cannot be timed.

---

## The numbers

Measured on the production deployment, 18 December 2026.

- HTML per page: **38 KB** home, **37 KB** register, **43 KB** aircraft page.
- JavaScript: **676 KB** uncompressed across all chunks; CSS: **29 KB**.
- Contrast: body text **16.3:1** light and **15.6:1** dark; muted text 6.0:1 and 7.1:1; the red as text 5.6:1 and 6.4:1.
- **6** sortable columns on the board; **3** routes plus a not-found page; **7** owned UI components.
- Seed data: **4** aircraft, **4** defects, three aircraft types, created by the app on first read.
- **3** roles, **3** demo accounts, one password, **2** signed cookies per browser (scope and identity).
- Proof that a role is enforced: signed in as the planner, the raise-defect form is replaced by a sentence naming the role, and the action refuses a forged post regardless.
- Proof of isolation: two browser sessions on the same tail. One raised a severity A defect and logged 1.4 hours, so G-OLNT reads **18,423.8** hours and state **AOG** there; the other still reads **18,422.4** hours, state serviceable, with no such defect.

---

## Running it locally

```bash
npm install
npm run dev      # http://localhost:3000
```

Optional: set `MONGODB_URI` (and `MONGODB_DB`, default `airframe`) to read and write a real database. Without it the app runs on the seed file and says so.

The session cookie is signed with `SESSION_SECRET`. If it is not set, the key is derived from `MONGODB_URI`, so a preview works without extra setup; set a dedicated secret of 32 characters or more wherever the cookie protects real data. Rotating the secret simply gives every visitor a fresh copy.

```bash
npm run build    # production build, TypeScript checked
```

---

## Deploying

Vercel builds every pull request as a preview and deploys `main` to production on merge. Environment variables in both Production and Preview: `MONGODB_URI` and `MONGODB_DB`, and `SESSION_SECRET` for a signing key separate from the database URI.

If a deployment has to be started by hand: **Deployments, then the "..." menu at the top right, then Create Deployment, then branch `main`**, which resolves as Production. The row-level **Redeploy** button fails silently on this project, with no error and no deployment, so do not spend an hour on it.

## How the work is run

Every change is a ticket on the board with acceptance criteria written before the code, built on its own branch, and promoted `feature → develop → staging → main` through pull requests, each carrying a review note. `TICKETS.md` in the repo mirrors the queue, and `DESIGN.md` records the type, colour and composition decisions with the measurements behind them.

The queue itself lives in section 30.2 of the Web Development Plan, and the next week's increment is written into it before the current week closes.

---

## Where it is going

Accounts and roles are done. Next: work orders, certifying sign-off with an append-only audit trail, MEL deferrals with computed expiry, parts and stock against work orders, and reliability per tail and per component.

The order is deliberate. A maintenance system is genuinely multi-role, and a signed release with an audit trail that survives an argument about who released an aircraft is the part that proves the engineering.
