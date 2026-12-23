import test from "node:test";
import assert from "node:assert/strict";

import { resolveTournament } from "../../src/lib/event-results/resolve-tournament.ts";

const a = (name) => ({ athlete: { name, gym: "G" } });
const from = (id) => ({ fromMatch: id });
const p = (place, name) => ({ place, athlete: { name, gym: "G" } });
const winnerNames = (winners) =>
  Object.fromEntries(Object.entries(winners).map(([id, w]) => [id, w?.name ?? null]));

// アダルト 白帯 フェザー級（7 名）
const sevenMatches = [
  { id: "45", label: "1マット45試合目", slots: [a("池野"), a("犬飼")] },
  { id: "47", label: "1マット47試合目", slots: [a("栗原"), a("松本")] },
  { id: "48", label: "1マット48試合目", slots: [a("三次"), a("Reynaldo")] },
  { id: "51", label: "1マット51試合目", slots: [a("相笠"), from("45")] },
  { id: "52", label: "1マット52試合目", slots: [from("47"), from("48")] },
  { id: "56", label: "1マット56試合目", slots: [from("51"), from("52")] },
];
const sevenPodium = [p(1, "栗原"), p(2, "相笠"), p(3, "池野"), p(3, "三次")];

test("7名で全試合の勝者が確定する", () => {
  const result = resolveTournament(sevenMatches, sevenPodium);
  assert.deepEqual(winnerNames(result.winners), {
    45: "池野",
    47: "栗原",
    48: "三次",
    51: "相笠",
    52: "栗原",
    56: "栗原",
  });
  assert.deepEqual(result.problems, []);
});

test("回戦名", () => {
  const result = resolveTournament(sevenMatches, sevenPodium);
  assert.deepEqual(result.rounds, [
    { label: "1回戦", matchIds: ["45", "47", "48"] },
    { label: "準決勝", matchIds: ["51", "52"] },
    { label: "決勝", matchIds: ["56"] },
  ]);
});

test("2名は決勝だけ", () => {
  const result = resolveTournament(
    [{ id: "1", label: "1マット1試合目", slots: [a("桐山"), a("室谷")] }],
    [p(1, "室谷"), p(2, "桐山")],
  );
  assert.deepEqual(winnerNames(result.winners), { 1: "室谷" });
  assert.deepEqual(result.rounds, [{ label: "決勝", matchIds: ["1"] }]);
  assert.deepEqual(result.problems, []);
});

function sixteen() {
  const matches = [];
  for (let i = 0; i < 8; i += 1) {
    matches.push({ id: `r1-${i}`, label: "", slots: [a(`s${i * 2}`), a(`s${i * 2 + 1}`)] });
  }
  for (let i = 0; i < 4; i += 1) {
    matches.push({ id: `qf-${i}`, label: "", slots: [from(`r1-${i * 2}`), from(`r1-${i * 2 + 1}`)] });
  }
  matches.push({ id: "sf-0", label: "", slots: [from("qf-0"), from("qf-1")] });
  matches.push({ id: "sf-1", label: "", slots: [from("qf-2"), from("qf-3")] });
  matches.push({ id: "f", label: "", slots: [from("sf-0"), from("sf-1")] });
  return matches;
}

test("16名では準々決勝で負けた選手の1回戦がnull", () => {
  // s0 が優勝、s8 が準優勝、s4（sf-0 側）と s12（sf-1 側）が 3 位
  const result = resolveTournament(sixteen(), [p(1, "s0"), p(2, "s8"), p(3, "s4"), p(3, "s12")]);
  const names = winnerNames(result.winners);
  assert.equal(names.f, "s0");
  assert.equal(names["sf-0"], "s0");
  assert.equal(names["sf-1"], "s8");
  assert.equal(names["qf-0"], "s0");
  assert.equal(names["qf-1"], "s4");
  assert.equal(names["qf-2"], "s8");
  assert.equal(names["qf-3"], "s12");
  // 準々決勝の勝者が勝ち上がってきた 1 回戦は確定する。
  assert.equal(names["r1-0"], "s0");
  assert.equal(names["r1-2"], "s4");
  assert.equal(names["r1-4"], "s8");
  assert.equal(names["r1-6"], "s12");
  // 準々決勝の敗者は入賞者から分からないため、その 1 回戦は確定しない。
  for (const id of ["r1-1", "r1-3", "r1-5", "r1-7"]) {
    assert.equal(names[id], null, id);
  }
  assert.deepEqual(result.problems, []);
});

test("優勝者が組み合わせにいない場合は全試合null", () => {
  const result = resolveTournament(sevenMatches, [p(1, "知らない人"), p(2, "相笠")]);
  assert.ok(Object.values(result.winners).every((w) => w === null));
  assert.ok(result.problems.length >= 1);
});

test("準優勝と優勝が同じ側の山にいる場合は全試合null", () => {
  // 栗原と三次はどちらも 52 側
  const result = resolveTournament(sevenMatches, [p(1, "栗原"), p(2, "三次")]);
  assert.ok(Object.values(result.winners).every((w) => w === null));
  assert.ok(result.problems.length >= 1);
});
