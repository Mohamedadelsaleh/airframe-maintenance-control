# Airframe

Maintenance control for a regional operator: fleet airworthiness, defects and the tech log.

Next.js 16 (App Router) · TypeScript · MongoDB · Framer Motion · Tailwind as a reset only.

## Screens

- `/` fleet board: airframe hours, cycles, distance to the next A-check, open defects
- `/tail/[tail]` one aircraft: defects, raise a defect, log hours, tech log
- `/defects` the register, filtered by severity

Two server actions write: `logHours` inserts a tech-log entry and increments the airframe; `raiseDefect` generates the next `DEF-` ref and grounds the aircraft on a severity A.

## Database

- Cluster: the shared MongoDB Atlas cluster the other apps in this set already use (the `apps_rw` user, read and write across databases).
- Database name: `airframe`, set by the `MONGODB_DB` environment variable. It reads and writes nothing outside that database.
- `MONGODB_URI` holds the connection string and is set in Vercel only. It is never committed, never written into this file, and never copied into another project.
- The first request seeds four aircraft and four defects if the collections are empty.

## Design

Decisions, the type swap, the numeral gate and the motion reference are in [DESIGN.md](./DESIGN.md).

## Deploying through the browser

Two things cost an hour the first time and should not cost it again.

1. GitHub's commit dialog does not appear in the accessibility tree. Clicking its confirm button by ref silently misses and the file is never created. Find the button's box with a script and click by coordinate instead.
2. Vercel's import page can leave the project created but unconnected, with no deployment and no error shown. Check Settings then Git for a connected repository before assuming the import failed; a push to main is what actually triggers the build.
