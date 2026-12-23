import type {
  BracketSlot,
  PodiumEntry,
  ResultAthlete,
  TournamentMatch,
} from "@/lib/event-results/types";

export type ResolvedTournament = {
  // 試合 id → 勝者。入賞者から論理的に一つに決まらない試合は null。
  winners: Record<string, ResultAthlete | null>;
  // 表示順の回戦。最後が "決勝"。
  rounds: { label: string; matchIds: string[] }[];
  // 組み合わせ表と入賞者の食い違い。1 つでもあれば winners はすべて null。
  problems: string[];
};

// 入賞者（優勝・準優勝・3位）と組み合わせ表から、勝者が確定する試合だけを求める。
// 決勝は優勝者の勝ち。ある試合の勝者と敗者が分かれば、それぞれが勝ち上がってきた
// 前の試合の勝者が分かる。準決勝の敗者は、その山にいる 3 位の選手。
// それより前の試合の敗者は入賞者から分からないため、そこから下は確定しない。
export function resolveTournament(
  matches: TournamentMatch[],
  podium: PodiumEntry[],
): ResolvedTournament {
  const problems: string[] = [];
  const byId = new Map(matches.map((match) => [match.id, match]));
  const winners: Record<string, ResultAthlete | null> = {};
  for (const match of matches) {
    winners[match.id] = null;
  }

  const referenced = new Set<string>();
  for (const match of matches) {
    for (const slot of match.slots) {
      if ("fromMatch" in slot) {
        if (!byId.has(slot.fromMatch)) {
          problems.push(`${match.id}: 存在しない試合 ${slot.fromMatch} を参照しています。`);
        }
        referenced.add(slot.fromMatch);
      }
    }
  }

  const finals = matches.filter((match) => !referenced.has(match.id));
  if (finals.length !== 1) {
    problems.push(`決勝が 1 試合に決まりません（${finals.length} 試合）。`);
    return { winners, rounds: [], problems };
  }
  const final = finals[0];

  // 各試合の山に含まれる選手と、決勝からの距離（回戦名に使う）。
  const athletesById = new Map<string, Map<string, ResultAthlete>>();
  const distanceById = new Map<string, number>();
  const parentById = new Map<string, string>();

  function collect(match: TournamentMatch, distance: number): Map<string, ResultAthlete> {
    distanceById.set(match.id, distance);
    const result = new Map<string, ResultAthlete>();
    for (const slot of match.slots) {
      for (const athlete of slotAthletes(slot, match.id, distance)) {
        result.set(athlete.name, athlete);
      }
    }
    athletesById.set(match.id, result);
    return result;
  }

  function slotAthletes(slot: BracketSlot, parentId: string, distance: number) {
    if ("athlete" in slot) {
      return [slot.athlete];
    }
    const child = byId.get(slot.fromMatch);
    if (!child) {
      return [];
    }
    parentById.set(child.id, parentId);
    return [...collect(child, distance + 1).values()];
  }

  collect(final, 0);

  const slotNames = (slot: BracketSlot) =>
    "athlete" in slot
      ? new Set([slot.athlete.name])
      : new Set(athletesById.get(slot.fromMatch)?.keys() ?? []);

  const thirdPlaces = podium.filter((entry) => entry.place === 3).map((entry) => entry.athlete);

  // 準決勝（決勝の直前の試合）の敗者は、その山にいる 3 位の選手。
  function semifinalLoser(matchId: string): ResultAthlete | null {
    if (parentById.get(matchId) !== final.id) {
      return null;
    }
    const inside = thirdPlaces.filter((athlete) =>
      athletesById.get(matchId)?.has(athlete.name),
    );
    if (inside.length > 1) {
      problems.push(`${matchId}: 同じ山に 3 位が ${inside.length} 名います。`);
    }
    return inside.length === 1 ? inside[0] : null;
  }

  function resolve(match: TournamentMatch, winner: ResultAthlete, loser: ResultAthlete | null) {
    winners[match.id] = winner;
    const winnerSlot = match.slots.findIndex((slot) => slotNames(slot).has(winner.name));
    if (winnerSlot === -1) {
      problems.push(`${match.id}: 勝者 ${winner.name} がこの試合の山にいません。`);
      return;
    }
    const loserSlot = 1 - winnerSlot;
    if (loser && !slotNames(match.slots[loserSlot]).has(loser.name)) {
      problems.push(
        `${match.id}: ${winner.name} と ${loser.name} が同じ側の山にいるか、${loser.name} がいません。`,
      );
      return;
    }

    const advance = (slot: BracketSlot, athlete: ResultAthlete) => {
      if (!("fromMatch" in slot)) {
        return;
      }
      const child = byId.get(slot.fromMatch);
      if (!child) {
        return;
      }
      const childLoser = semifinalLoser(child.id);
      if (childLoser && childLoser.name === athlete.name) {
        problems.push(`${child.id}: ${athlete.name} が勝者と 3 位の両方になっています。`);
        return;
      }
      resolve(child, athlete, childLoser);
    };

    advance(match.slots[winnerSlot], winner);
    if (loser) {
      advance(match.slots[loserSlot], loser);
    }
  }

  const champion = podium.find((entry) => entry.place === 1)?.athlete;
  const runnerUp = podium.find((entry) => entry.place === 2)?.athlete ?? null;
  if (!champion) {
    problems.push("優勝者がいません。");
  } else if (!athletesById.get(final.id)?.has(champion.name)) {
    problems.push(`優勝者 ${champion.name} が組み合わせ表にいません。`);
  } else {
    resolve(final, champion, runnerUp);
  }

  const maxDistance = Math.max(...distanceById.values());
  const rounds: ResolvedTournament["rounds"] = [];
  for (let distance = maxDistance; distance >= 0; distance -= 1) {
    const matchIds = matches
      .filter((match) => distanceById.get(match.id) === distance)
      .map((match) => match.id);
    if (matchIds.length === 0) {
      continue;
    }
    const label =
      distance === 0 ? "決勝" : distance === 1 ? "準決勝" : `${maxDistance - distance + 1}回戦`;
    rounds.push({ label, matchIds });
  }

  if (problems.length > 0) {
    for (const id of Object.keys(winners)) {
      winners[id] = null;
    }
  }

  return { winners, rounds, problems };
}
