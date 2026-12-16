# Tickets

The board is the issues list, linked into the project: https://github.com/users/Mohamedadelsaleh/projects/3
The queue itself lives in section 30.2 of the Web Development Plan. This file mirrors the current week so the work reads inside the repo.

## Week 1 - accounts and roles (21-27 December 2026)

Milestone: Week 1 - accounts and roles. Epic: #1. Stories: #7, #8, #9.

- #10 User model, password hashing and session cookie
- #11 Sign-in and sign-out, and every unauthenticated visit redirected
- #12 Role model with server-side guards on every action
- #13 Attribution: actor and time on defects and tech-log entries
- #14 Rename the package from coldchain to airframe
- #15 Repo scaffolding: issue template, labels, milestones, TICKETS.md

## The path a change takes

Feature branch off develop, PR into develop, PR into staging, PR into main. Squash into develop, merge commit on promotion. Every PR names its ticket and carries a review comment before it merges. Nothing closes until it is on main and checked on the live deployment.
