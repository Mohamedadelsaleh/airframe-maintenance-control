import test from "node:test";
import assert from "node:assert/strict";

import { checkRelease } from "./release.ts";

const base = {
  role: "certifying" as const,
  state: "awaiting_inspection" as const,
  licence: "UK.66.12345",
  attestation: true,
  outcome: "rectified" as const,
  today: "2026-12-30",
};

test("certifying staff with a licence and the attestation may release", () => {
  const r = checkRelease(base);
  assert.equal(r.ok, true);
});

test("an engineer cannot release, and is told so", () => {
  const r = checkRelease({ ...base, role: "engineer" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.error, /Only certifying staff/);
});

test("a planner cannot release either", () => {
  const r = checkRelease({ ...base, role: "planner" });
  assert.equal(r.ok, false);
});

test("a job that is not awaiting inspection cannot be released", () => {
  const r = checkRelease({ ...base, state: "in_work" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.error, /awaiting inspection/);
});

test("a missing licence is refused by name", () => {
  const r = checkRelease({ ...base, licence: "   " });
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.error, /licence number/);
});

test("a licence that is too short is refused", () => {
  const r = checkRelease({ ...base, licence: "UK1" });
  assert.equal(r.ok, false);
});

test("an unticked attestation is refused by name", () => {
  const r = checkRelease({ ...base, attestation: false });
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.error, /attestation/);
});

test("the defect outcome is required", () => {
  const r = checkRelease({ ...base, outcome: "" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.error, /what happened to the defect/);
});

test("a deferral needs a future date", () => {
  const missing = checkRelease({ ...base, outcome: "deferred" });
  assert.equal(missing.ok, false);
  const past = checkRelease({ ...base, outcome: "deferred", melDue: "2026-12-29" });
  assert.equal(past.ok, false);
  const good = checkRelease({ ...base, outcome: "deferred", melDue: "2027-01-10" });
  assert.equal(good.ok, true);
});

test("the licence is returned trimmed", () => {
  const r = checkRelease({ ...base, licence: "  UK.66.12345  " });
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.licence, "UK.66.12345");
});

test("a role is never used as a bare noun", () => {
  const engineer = checkRelease({ ...base, role: "engineer" });
  assert.equal(engineer.ok, false);
  if (!engineer.ok) assert.equal(engineer.error, "Only certifying staff can release a work order. An engineer cannot release.");
  const planner = checkRelease({ ...base, role: "planner" });
  assert.equal(planner.ok, false);
  if (!planner.ok) assert.equal(planner.error, "Only certifying staff can release a work order. A planner cannot release.");
  assert.ok(!/A certifying|An certifying/.test(engineer.ok ? "" : engineer.error));
});
