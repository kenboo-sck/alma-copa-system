// 大会の対戦表・結果のデータ型。
// このファイルと src/lib/event-results/ の他のファイルは、Node.js のテスト（node --test）からも
// 直接読み込むため、実行時の import を持たない（import type だけにする）。

export type ResultAthlete = { name: string; gym: string };

export type Place = 1 | 2 | 3;

export type PodiumEntry = { place: Place; athlete: ResultAthlete };

// トーナメントの枠。1 回戦から出る選手は athlete、前の試合の勝者が入る枠は fromMatch。
export type BracketSlot = { athlete: ResultAthlete } | { fromMatch: string };

export type TournamentMatch = {
  id: string;
  // 例: "1マット30試合目"
  label: string;
  slots: [BracketSlot, BracketSlot];
};

export type LeagueMatch = {
  id: string;
  label: string;
  athletes: [ResultAthlete, ResultAthlete];
};

export type CategoryBracket =
  | { format: "tournament"; matches: TournamentMatch[] }
  // リーグ戦の勝敗は記録しない（全員 1 勝 1 敗の可能性を否定できないため）。
  | { format: "league"; matches: LeagueMatch[] }
  // エントリー 1 名で試合なし
  | { format: "single" }
  // 組み合わせ表の画像がない
  | { format: "missing" };

export type ResultGroupId =
  | "kids"
  | "gi-men-adult"
  | "gi-men-master"
  | "gi-women"
  | "nogi-men";

export type IndividualCategory = {
  id: string;
  group: ResultGroupId;
  division: "gi" | "nogi";
  // 大会結果の表記。例: "アダルト 白帯 フェザー級"
  title: string;
  podium: PodiumEntry[];
  bracket: CategoryBracket;
  // 食い違い・欠場などの注記（画面に表示する）
  note?: string;
  // true なら対戦表を出さず、入賞者だけを載せる（不明なところは掲載しない方針）。
  // 組み合わせ表と結果が合わない、または勝者が分からない試合がある場合に使う。
  podiumOnly?: true;
};

export type TeamEntry = { name: string; members: string[] };

export type TeamMatch = {
  id: string;
  label: string;
  teams: [TeamEntry, TeamEntry];
  // 勝ったチームの添字。確定しない場合は null。
  winner: 0 | 1 | null;
};

export type TeamCategory = {
  id: string;
  title: string;
  matches: TeamMatch[];
  podium: { place: Place; team: string }[];
  note?: string;
};

export type EventResults = {
  eventId: string;
  eventTitle: string;
  groups: { id: ResultGroupId; label: string }[];
  individual: IndividualCategory[];
  teams: TeamCategory[];
  footnote?: string;
};
