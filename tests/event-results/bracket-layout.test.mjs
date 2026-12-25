import test from "node:test";
import assert from "node:assert/strict";

import { layoutBracket } from "../../src/lib/event-results/bracket-layout.ts";

const a = (name) => ({ athlete: { name, gym: "G" } });
const f = (id) => ({ fromMatch: id });
const m = (id, s1, s2) => ({ id, label: `${id}試合目`, slots: [s1, s2] });

test("4名: 選手は左端に上から並び、決勝は右端", () => {
  const layout = layoutBracket([
    m("1", a("A"), a("B")),
    m("2", a("C"), a("D")),
    m("3", f("1"), f("2")),
  ]);
  assert.equal(layout.columns, 2);
  assert.equal(layout.rows, 4);
  assert.deepEqual(
    layout.entries.map((e) => [e.athlete.name, e.row, e.toColumn]),
    [
      ["A", 0, 1],
      ["B", 1, 1],
      ["C", 2, 1],
      ["D", 3, 1],
    ],
  );
  const byId = Object.fromEntries(layout.matches.map((x) => [x.id, x]));
  assert.equal(byId["1"].column, 1);
  assert.equal(byId["1"].y, 1);
  assert.equal(byId["2"].y, 3);
  assert.equal(byId["3"].column, 2);
  assert.equal(byId["3"].y, 2);
  assert.deepEqual(byId["3"].slotYs, [1, 3]);
  assert.deepEqual(byId["3"].slotColumns, [1, 1]);
});

test("シードの選手は左端から、途中の回戦まで線を伸ばす", () => {
  // アダルト 白帯 ライトフェザー級と同じ形（7名）。
  const layout = layoutBracket([
    m("30", a("池田"), a("カーン")),
    m("34", a("石森"), a("亀森")),
    m("40", a("鈴木"), a("髙橋")),
    m("44", f("30"), f("34")),
    m("46", a("小林"), f("40")),
    m("50", f("44"), f("46")),
  ]);
  assert.equal(layout.columns, 3);
  assert.equal(layout.rows, 7);
  const kobayashi = layout.entries.find((e) => e.athlete.name === "小林");
  assert.equal(kobayashi.row, 4);
  assert.equal(kobayashi.toColumn, 2);
  const byId = Object.fromEntries(layout.matches.map((x) => [x.id, x]));
  assert.deepEqual(byId["46"].slotColumns, [0, 1]);
  assert.deepEqual(byId["46"].slotYs, [4.5, 6]);
  assert.equal(byId["46"].y, 5.25);
  assert.equal(byId["50"].y, 3.625);
});

test("2名は決勝1列だけ", () => {
  const layout = layoutBracket([m("final", a("A"), a("B"))]);
  assert.equal(layout.columns, 1);
  assert.equal(layout.rows, 2);
  assert.equal(layout.matches[0].y, 1);
});

test("決勝が1試合に決まらない組み合わせは null", () => {
  assert.equal(layoutBracket([m("1", a("A"), a("B")), m("2", a("C"), a("D"))]), null);
});
