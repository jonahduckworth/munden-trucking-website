import { test } from "node:test";
import assert from "node:assert/strict";
import { shouldGenerate } from "./blog-schedule-gate.mjs";

const run = (id, at, extra = {}) => ({
  id, run_number: id, created_at: `2026-12-14T${at}:00Z`,
  event: "schedule", head_branch: "main", ...extra,
});
const check = (runs, runId = "2", extra = {}) =>
  shouldGenerate({ date: "2026-12-14", attempt: "1", runId, runs, ...extra });

test("first recorded run may generate; backup covers an absent primary", () => {
  assert.equal(check([run(2, "17:07")]), true);
  assert.equal(check([run(2, "17:47")]), true);
});
test("overlap and failed or cancelled primary never auto-retry the generator", () => {
  for (const conclusion of ["success", "failure", "cancelled", null]) {
    const runs = [run(2, "17:47"), run(1, "17:16", { conclusion })];
    assert.equal(check(runs), false);
    assert.equal(check(runs, "1"), true);
  }
});
test("manual runs do not claim the scheduled slot; scheduled reruns do not generate", () => {
  const runs = [run(1, "17:07", { event: "workflow_dispatch" }), run(2, "17:47")];
  assert.equal(check(runs), true);
  assert.equal(check(runs, "2", { attempt: "2" }), false);
});
test("missing evidence fails closed and off-slot runs are ignored", () => {
  assert.throws(() => check([]), /Cannot verify/);
  assert.equal(check([run(2, "05:31")]), false);
  assert.equal(check([], "2", { date: "2026-12-15" }), false);
});
