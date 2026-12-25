import type {
  EventResults,
  IndividualCategory,
  ResultAthlete,
  TeamCategory,
} from "@/lib/event-results/types";

// 画像から読み取ったデータの書き間違いを見つける。問題の説明を返す（空なら問題なし）。
// トーナメントの勝ち上がりの食い違いは resolveTournament が見つける。
export function validateEventResults(
  results: EventResults,
  gyms: readonly string[],
): string[] {
  const problems: string[] = [];
  const knownGyms = new Set(gyms);
  const groupIds = new Set(results.groups.map((group) => group.id));
  const seenIds = new Set<string>();
  // 選手名 → 最初に見た所属。同じ選手の所属の書き分けを見つける。
  const gymByAthlete = new Map<string, { gym: string; where: string }>();

  const checkAthlete = (athlete: ResultAthlete, where: string) => {
    if (!knownGyms.has(athlete.gym)) {
      problems.push(`${where}: ${athlete.name} の所属「${athlete.gym}」が一覧にありません。`);
    }
    const seen = gymByAthlete.get(athlete.name);
    if (!seen) {
      gymByAthlete.set(athlete.name, { gym: athlete.gym, where });
    } else if (seen.gym !== athlete.gym) {
      problems.push(
        `${where}: ${athlete.name} の所属「${athlete.gym}」が ${seen.where} の「${seen.gym}」と違います。`,
      );
    }
  };

  const checkId = (id: string) => {
    if (seenIds.has(id)) {
      problems.push(`カテゴリー id ${id} が重複しています。`);
    }
    seenIds.add(id);
  };

  for (const category of results.individual) {
    checkId(category.id);
    if (!groupIds.has(category.group)) {
      problems.push(`${category.id}: 区分 ${category.group} が groups にありません。`);
    }
    checkIndividual(category, checkAthlete, problems);
  }

  for (const category of results.teams) {
    checkId(category.id);
    checkTeams(category, problems);
  }

  return problems;
}

function checkIndividual(
  category: IndividualCategory,
  checkAthlete: (athlete: ResultAthlete, where: string) => void,
  problems: string[],
) {
  const where = category.title;
  for (const entry of category.podium) {
    checkAthlete(entry.athlete, where);
  }

  const bracket = category.bracket;
  if (bracket.format === "tournament") {
    for (const match of bracket.matches) {
      for (const slot of match.slots) {
        if ("athlete" in slot) {
          checkAthlete(slot.athlete, where);
        }
      }
    }
  } else if (bracket.format === "league") {
    const names = new Set<string>();
    for (const match of bracket.matches) {
      for (const athlete of match.athletes) {
        checkAthlete(athlete, where);
        names.add(athlete.name);
      }
    }
    for (const entry of category.podium) {
      if (!names.has(entry.athlete.name)) {
        problems.push(`${where}: 入賞者 ${entry.athlete.name} がリーグ戦の組み合わせにいません。`);
      }
    }
  }
}

function checkTeams(category: TeamCategory, problems: string[]) {
  const placeOf = new Map(category.podium.map((entry) => [entry.team, entry.place]));
  for (const match of category.matches) {
    if (match.winner === null) {
      continue;
    }
    const winner = match.teams[match.winner].name;
    const loser = match.teams[1 - match.winner].name;
    const winnerPlace = placeOf.get(winner);
    const loserPlace = placeOf.get(loser);
    if (winnerPlace !== undefined && loserPlace !== undefined && winnerPlace >= loserPlace) {
      problems.push(
        `${category.id}: ${match.label} の勝者 ${winner}（${winnerPlace}位）が ${loser}（${loserPlace}位）より下位です。`,
      );
    }
  }
}
