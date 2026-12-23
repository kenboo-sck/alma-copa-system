import test from "node:test";
import assert from "node:assert/strict";

import { copaAlmaNorth2026 } from "../../src/data/event-results/copa-alma-north-2026.ts";
import { EVENT_IDS_WITH_RESULTS } from "../../src/data/event-results/event-ids.ts";
import { GYMS } from "../../src/data/event-results/gyms.ts";
import { resolveTournament } from "../../src/lib/event-results/resolve-tournament.ts";
import { validateEventResults } from "../../src/lib/event-results/validate.ts";

test("NORTH 2026 のデータに問題がない", () => {
  assert.deepEqual(validateEventResults(copaAlmaNorth2026, GYMS), []);
});

test("NORTH 2026 のトーナメントは組み合わせ表と入賞者が一致する", (t) => {
  const noted = [];
  for (const category of copaAlmaNorth2026.individual) {
    if (category.bracket.format !== "tournament") {
      continue;
    }
    const { problems } = resolveTournament(category.bracket.matches, category.podium);
    if (category.note) {
      noted.push(`${category.title}: ${problems.join(" / ") || "（問題なし）"}`);
      continue;
    }
    assert.deepEqual(problems, [], category.title);
  }
  for (const line of noted) {
    t.diagnostic(`注記つき: ${line}`);
  }
});

test("NORTH 2026 の eventId がリンク用の一覧にある", () => {
  assert.equal(copaAlmaNorth2026.eventId, "ojlChq1xqZq1k2PAWQSr");
  assert.ok(EVENT_IDS_WITH_RESULTS.includes(copaAlmaNorth2026.eventId));
});

test("NORTH 2026 は個人戦47カテゴリー・団体戦6カテゴリー", () => {
  assert.equal(copaAlmaNorth2026.individual.length, 47);
  assert.equal(copaAlmaNorth2026.teams.length, 6);
});
