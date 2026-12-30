Board: epics, stories and tickets, four columns: Backlog, This week, In review, Done.
https://github.com/users/Mohamedadelsaleh/projects/3

The queue itself lives in section 30.2 of the Web Development Plan. Every week below is a milestone, and every item is an issue linked into the board.

## Unplanned - the public write boundary (18 December 2026) - 1 ticket
Ticket #78, fixed on branch `feat/session-sandbox`, pull request #77. Per-visitor session scope with a signed cookie, TTL cleanup, sandbox notice, README pair updated. Not part of a weekly increment; it closes before the app is shared.

## Unplanned - the tester's first pass (26 December 2026) - 4 tickets
Filed by the tester from a pass on production and fixed on branch `fix/86-overdue-seed`, pull requests #91 to #93. Not part of a weekly increment.
- #86, S2: an overdue A-check read as `-11 days` and `0 days`. A past due date is now an overdue state in the accent colour on the tail page, in the `Next A-check` column and in the KPI card, and the seeded fleet is re-anchored to the calendar once a day so a visitor in January meets a plausible fleet.
- #88, S3: the accent was on the defect-count pills and missing from the active nav item. Count pills are neutral; the active nav item carries the accent; DESIGN.md records the overdue state as the accent's fourth place.
- #89, S3: the tech log had no column headers. It is a table now, with Hours, Cycles, By and Logged.
- #90, S3: the tech log's times were UTC with no label. They are labelled `Z`, and the KPI card carries the short date while the tables carry the full one.

## Week 1 - accounts and roles (21-27 December 2026) - 3 stories, 6 tickets
Epic #1. Stories #7, #8, #9. Tickets #10, #11, #12, #13, #14, #15.

## Week 2 - work orders (28 December - 3 January) - 2 stories, 4 tickets
Epic #2. Stories #19, #20. Tickets #21, #22, #23, #24. Built on branch `feat/21-work-orders`, pull requests #95 to #97.
Plus two tester findings fixed in the same promotion: #87 (an empty defect description and negative hours failed silently) and #94 (the active nav item was a solid accent block, louder than the groundings).

## Week 3 - certifying sign-off and the audit trail (4-10 January) - 2 stories, 4 tickets
Epic #3. Stories #25, #26. Tickets #27, #28, #29, #30. Built on branch `feat/27-release-to-service`, pull requests #124 to #129.
Closes #123 as well: the release asks what happened to the defect, closes or defers it, and returns the tail to service only when no grounding defect is left open, naming the ones that keep it on ground. The refusal rules are covered by `npm test`.
Plus the tester's week-3 pass, fixed in pull requests #137 to #139: #135 (an outcome was pre-selected for the signer), #134 (a validation failure wiped the licence number), #136 (the banner called a tail serviceable while the board showed CHECK). Each fix was checked on production and its DOM values are recorded on the issue.

## Week 4 - MEL deferrals with the real rules (11-17 January) - 2 stories, 4 tickets
Epic #4. Stories #31, #32. Tickets #33, #34, #35, #36.

## Week 5 - parts and stock against work orders (18-24 January) - 2 stories, 4 tickets
Epic #5. Stories #37, #38. Tickets #39, #40, #41, #42.

## Week 6 - reliability per tail and per component (25-31 January) - 2 stories, 4 tickets
Epic #6. Stories #43, #44. Tickets #45, #46, #47, #48.

## After week 6
A-check forecast and maintenance planning; inspection checklists as task cards; a document library with expiry; scheduled digests; defect photo capture; a performance pass at 5,000-row lists; a security and hardening pass. Each gets its week and its tickets before the week starts.

## The path a change takes

Feature branch off develop, PR into develop, PR into staging, PR into main. Squash into develop, merge commit on promotion. Every PR names its ticket and carries a review comment before it merges. Nothing closes until it is on main and checked on the live deployment.
