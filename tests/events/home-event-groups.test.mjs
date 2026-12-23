import test from "node:test";
import assert from "node:assert/strict";

import { groupEventsForHome } from "../../src/features/events/home-event-groups.ts";

const ev = (id, label, date) => ({
  id,
  label,
  eventDate: date ? new Date(date) : null,
});
const stateOf = (event) => ({ label: event.label, canEnter: event.label === "受付中" });
const ids = (events) => events.map((event) => event.id);

test("受付中・これから・終了に分ける", () => {
  const groups = groupEventsForHome(
    [ev("a", "受付中", "2027-03-01"), ev("b", "受付終了", "2026-12-20"), ev("c", "受付前", "2027-05-01"), ev("d", "受付準備中", "2027-06-01")],
    stateOf,
  );
  assert.deepEqual(ids(groups.accepting), ["a"]);
  assert.deepEqual(ids(groups.upcoming), ["c", "d"]);
  assert.deepEqual(ids(groups.ended), ["b"]);
});

test("終了した大会は開催日の新しい順（日付なしは最後）", () => {
  const groups = groupEventsForHome(
    [ev("old", "受付終了", "2026-05-01"), ev("none", "受付終了", null), ev("new", "受付終了", "2026-12-20")],
    stateOf,
  );
  assert.deepEqual(ids(groups.ended), ["new", "old", "none"]);
});

test("受付中とこれからの大会は渡された順のまま", () => {
  const groups = groupEventsForHome(
    [ev("x", "受付中", "2027-01-01"), ev("y", "受付中", "2027-02-01")],
    stateOf,
  );
  assert.deepEqual(ids(groups.accepting), ["x", "y"]);
});
