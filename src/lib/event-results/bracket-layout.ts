import type { ResultAthlete, TournamentMatch } from "@/lib/event-results/types";

// トーナメント表（左から右へ勝ち上がる図）の配置を、行・列の単位で求める。
// 列 0 は選手名。列 1 以降は各回戦の勝者欄で、決勝が一番右（列 = columns）。
// 行は選手 1 人につき 1 行。y は行の中心（行 i の中心 = i + 0.5）。

export type BracketEntry = {
  athlete: ResultAthlete;
  row: number;
  // この選手が最初に戦う試合の列。シードの選手ほど右になる（線が長く伸びる）。
  toColumn: number;
};

export type BracketMatchLayout = {
  id: string;
  label: string;
  column: number;
  y: number;
  // 2 つの枠それぞれの、線の出どころ（列と y）。選手なら列 0、前の試合ならその試合の列。
  slotColumns: [number, number];
  slotYs: [number, number];
};

export type BracketLayout = {
  columns: number;
  rows: number;
  entries: BracketEntry[];
  matches: BracketMatchLayout[];
};

export function layoutBracket(matches: TournamentMatch[]): BracketLayout | null {
  const byId = new Map(matches.map((match) => [match.id, match]));
  const referenced = new Set<string>();
  for (const match of matches) {
    for (const slot of match.slots) {
      if ("fromMatch" in slot) {
        if (!byId.has(slot.fromMatch) || referenced.has(slot.fromMatch)) {
          return null;
        }
        referenced.add(slot.fromMatch);
      }
    }
  }
  const finals = matches.filter((match) => !referenced.has(match.id));
  if (finals.length !== 1) {
    return null;
  }

  // 決勝からの距離（決勝 = 0）。
  const distance = new Map<string, number>();
  const stack: [string, number][] = [[finals[0].id, 0]];
  while (stack.length > 0) {
    const [id, d] = stack.pop()!;
    if (distance.has(id)) {
      return null;
    }
    distance.set(id, d);
    for (const slot of byId.get(id)!.slots) {
      if ("fromMatch" in slot) {
        stack.push([slot.fromMatch, d + 1]);
      }
    }
  }
  if (distance.size !== matches.length) {
    return null;
  }

  const columns = Math.max(...distance.values()) + 1;
  const columnOf = (id: string) => columns - distance.get(id)!;
  const entries: BracketEntry[] = [];
  const layouts: BracketMatchLayout[] = [];

  // 組み合わせ表の上から順に選手へ行を割り当て、試合の y は 2 つの枠の中間にする。
  function place(match: TournamentMatch): number {
    const column = columnOf(match.id);
    const slotColumns: number[] = [];
    const slotYs: number[] = [];
    for (const slot of match.slots) {
      if ("athlete" in slot) {
        const row = entries.length;
        entries.push({ athlete: slot.athlete, row, toColumn: column });
        slotColumns.push(0);
        slotYs.push(row + 0.5);
      } else {
        const child = byId.get(slot.fromMatch)!;
        slotYs.push(place(child));
        slotColumns.push(columnOf(child.id));
      }
    }
    const y = (slotYs[0] + slotYs[1]) / 2;
    layouts.push({
      id: match.id,
      label: match.label,
      column,
      y,
      slotColumns: [slotColumns[0], slotColumns[1]],
      slotYs: [slotYs[0], slotYs[1]],
    });
    return y;
  }
  place(finals[0]);

  return { columns, rows: entries.length, entries, matches: layouts };
}
