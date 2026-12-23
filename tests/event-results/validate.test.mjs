import test from "node:test";
import assert from "node:assert/strict";

import { validateEventResults } from "../../src/lib/event-results/validate.ts";

const GYMS = ["ジムA", "ジムB", "フリー"];
const athlete = (name, gym = "ジムA") => ({ name, gym });

function base(overrides = {}) {
  return {
    eventId: "e1",
    eventTitle: "テスト大会",
    groups: [{ id: "kids", label: "キッズ柔術" }],
    individual: [
      {
        id: "c1",
        group: "kids",
        division: "gi",
        title: "白帯 U9-30kg",
        podium: [
          { place: 1, athlete: athlete("一郎") },
          { place: 2, athlete: athlete("二郎", "ジムB") },
        ],
        bracket: {
          format: "tournament",
          matches: [
            {
              id: "m1",
              label: "1マット1試合目",
              slots: [{ athlete: athlete("一郎") }, { athlete: athlete("二郎", "ジムB") }],
            },
          ],
        },
      },
    ],
    teams: [],
    ...overrides,
  };
}

test("正しいデータは問題なし", () => {
  assert.deepEqual(validateEventResults(base(), GYMS), []);
});

test("所属は GYMS の一覧に含まれる", () => {
  const data = base();
  data.individual[0].podium[1].athlete.gym = "じむB";
  const problems = validateEventResults(data, GYMS);
  assert.ok(problems.some((line) => line.includes("二郎") && line.includes("「じむB」が一覧にありません")));
});

test("試合の選手の所属も GYMS で確認する", () => {
  const data = base();
  data.individual[0].bracket.matches[0].slots[0].athlete.gym = "ジムZ";
  assert.match(validateEventResults(data, GYMS).join("\n"), /ジムZ/);
});

test("カテゴリー id の重複を検出する", () => {
  const data = base();
  data.individual.push({ ...data.individual[0] });
  assert.match(validateEventResults(data, GYMS).join("\n"), /c1/);
});

test("カテゴリーの group は groups にあるものだけ", () => {
  const data = base();
  data.individual[0].group = "nogi-men";
  assert.match(validateEventResults(data, GYMS).join("\n"), /nogi-men/);
});

test("リーグ戦の選手は入賞者と組み合わせで一致する", () => {
  const data = base();
  data.individual[0].bracket = {
    format: "league",
    matches: [
      { id: "l1", label: "", athletes: [athlete("一郎"), athlete("三郎")] },
      { id: "l2", label: "", athletes: [athlete("一郎"), athlete("四郎")] },
      { id: "l3", label: "", athletes: [athlete("三郎"), athlete("四郎")] },
    ],
  };
  assert.match(validateEventResults(data, GYMS).join("\n"), /二郎/);
});

test("同じ選手の所属がデータ内で食い違うと検出する", () => {
  const data = base();
  data.individual[0].bracket.matches[0].slots[1].athlete.gym = "ジムA";
  assert.match(validateEventResults(data, GYMS).join("\n"), /二郎/);
});

test("団体戦の winner が null 以外なら優勝・準優勝と矛盾しない", () => {
  const data = base({
    teams: [
      {
        id: "t1",
        title: "キッズ",
        matches: [
          {
            id: "tm1",
            label: "第7試合",
            teams: [
              { name: "チームA", members: ["a"] },
              { name: "チームB", members: ["b"] },
            ],
            winner: 1,
          },
        ],
        podium: [
          { place: 1, team: "チームA" },
          { place: 2, team: "チームB" },
        ],
      },
    ],
  });
  assert.match(validateEventResults(data, GYMS).join("\n"), /t1/);
});
