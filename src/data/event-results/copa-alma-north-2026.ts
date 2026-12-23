import type {
  BracketSlot,
  EventResults,
  IndividualCategory,
  LeagueMatch,
  PodiumEntry,
  ResultAthlete,
  TournamentMatch,
} from "@/lib/event-results/types";

// COPA ALMA NORTH 2026 の対戦表・結果。
// 主催者から受け取った画像（組み合わせ表・試合順・大会結果）から読み取った。
// 所属名は src/data/event-results/gyms.ts の表記にそろえている。
// 試合の勝者はここには書かない（入賞者から resolveTournament で求める）。

const athlete = (name: string, gym: string): ResultAthlete => ({ name, gym });
const slot = (name: string, gym: string): BracketSlot => ({ athlete: athlete(name, gym) });
const from = (matchId: string): BracketSlot => ({ fromMatch: matchId });
const match = (id: string, label: string, a: BracketSlot, b: BracketSlot): TournamentMatch => ({
  id,
  label,
  slots: [a, b],
});
const league = (
  id: string,
  label: string,
  a: ResultAthlete,
  b: ResultAthlete,
): LeagueMatch => ({ id, label, athletes: [a, b] });
const first = (name: string, gym: string): PodiumEntry => ({ place: 1, athlete: athlete(name, gym) });
const second = (name: string, gym: string): PodiumEntry => ({ place: 2, athlete: athlete(name, gym) });
const third = (name: string, gym: string): PodiumEntry => ({ place: 3, athlete: athlete(name, gym) });

const AFGB = "ALMA FIGHT GYM BASE";

const kids: IndividualCategory[] = [
  {
    id: "kids-yellow-u13-55",
    group: "kids",
    division: "gi",
    title: "黄帯 U13-55kg",
    podium: [first("室谷 旬輝", AFGB), second("桐山 泰規", "江別柔術")],
    bracket: {
      format: "tournament",
      matches: [match("k1-1", "1マット1試合目", slot("桐山 泰規", "江別柔術"), slot("室谷 旬輝", AFGB))],
    },
  },
];

// league / from は後続のカテゴリーで使う。
void league;
void from;

export const copaAlmaNorth2026: EventResults = {
  eventId: "ojlChq1xqZq1k2PAWQSr",
  eventTitle: "COPA ALMA NORTH 2026",
  groups: [
    { id: "kids", label: "キッズ柔術" },
    { id: "gi-men-adult", label: "男子Gi ジュブナイル・アダルト" },
    { id: "gi-men-master", label: "男子Gi マスター" },
    { id: "gi-women", label: "女子Gi" },
    { id: "nogi-men", label: "男子No-Gi" },
  ],
  individual: [...kids],
  teams: [],
  footnote: "個人戦47カテゴリー・団体戦6カテゴリー（欠場者を除く）",
};
