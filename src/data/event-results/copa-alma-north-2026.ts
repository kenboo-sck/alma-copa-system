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
const OL = "オーバーリミット札幌";
const CHIBA = "千羽柔術";
const EBETSU = "江別柔術";
const TEINE = "ブラジリアン柔術 手稲キッズクラブ";

// 2 名のトーナメント（1 試合）
function final2(
  id: string,
  title: string,
  label: string,
  a: ResultAthlete,
  b: ResultAthlete,
  winner: ResultAthlete,
  group: IndividualCategory["group"],
  division: IndividualCategory["division"] = "gi",
): IndividualCategory {
  const loser = winner.name === a.name ? b : a;
  return {
    id,
    group,
    division,
    title,
    podium: [
      { place: 1, athlete: winner },
      { place: 2, athlete: loser },
    ],
    bracket: {
      format: "tournament",
      matches: [match("final", label, { athlete: a }, { athlete: b })],
    },
  };
}

// ---- キッズ柔術（大会結果 1/4） ----

const kids: IndividualCategory[] = [
  final2(
    "kids-white-u9-30",
    "白帯 U9-30kg",
    "2マット7試合目",
    athlete("姜世仁", OL),
    athlete("柴野 寿基", EBETSU),
    athlete("姜世仁", OL),
    "kids",
  ),
  {
    id: "kids-white-u9-34",
    group: "kids",
    division: "gi",
    title: "白帯 U9-34kg",
    podium: [
      first("進藤 虹輝", AFGB),
      second("香川 翔", EBETSU),
      third("溝口 湊", TEINE),
      third("上井 健太郎", EBETSU),
    ],
    bracket: {
      format: "tournament",
      matches: [
        match("3", "2マット3試合目", slot("香川 翔", EBETSU), slot("溝口 湊", TEINE)),
        match("4", "2マット4試合目", slot("上井 健太郎", EBETSU), slot("進藤 虹輝", AFGB)),
        match("8", "2マット8試合目", from("3"), from("4")),
      ],
    },
  },
  {
    id: "kids-white-u9-37",
    group: "kids",
    division: "gi",
    title: "白帯 U9-37kg",
    podium: [
      first("橘井 寿", AFGB),
      second("野口 真凪翔", AFGB),
      third("齊藤 嬉一", EBETSU),
    ],
    bracket: {
      format: "league",
      matches: [
        league("5", "1マット5試合目", athlete("橘井 寿", AFGB), athlete("齊藤 嬉一", EBETSU)),
        league("9", "1マット9試合目", athlete("橘井 寿", AFGB), athlete("野口 真凪翔", AFGB)),
        league("13", "1マット13試合目", athlete("齊藤 嬉一", EBETSU), athlete("野口 真凪翔", AFGB)),
      ],
    },
  },
  final2(
    "kids-grey-u9-45",
    "灰帯 U9-45kg",
    "1マット11試合目",
    athlete("進藤 俐空", AFGB),
    athlete("柴野 寿基", EBETSU),
    athlete("進藤 俐空", AFGB),
    "kids",
  ),
  final2(
    "kids-grey-u9-50",
    "灰帯 U9-50kg",
    "1マット6試合目",
    athlete("長多 音輝", "江別道場"),
    athlete("室谷 春輝", AFGB),
    athlete("長多 音輝", "江別道場"),
    "kids",
  ),
  final2(
    "kids-u11-white-45",
    "U11 白帯-45kg",
    "1マット10試合目",
    athlete("河田 大和", OL),
    athlete("横山 新", "CORE QUEST KUSHIRO"),
    athlete("横山 新", "CORE QUEST KUSHIRO"),
    "kids",
  ),
  final2(
    "kids-u11-white-50",
    "U11 白帯-50kg",
    "1マット7試合目",
    athlete("田川 優空", EBETSU),
    athlete("榎本 智貴", "パラエストラ札幌"),
    athlete("田川 優空", EBETSU),
    "kids",
  ),
  {
    id: "kids-u11-white-55",
    group: "kids",
    division: "gi",
    title: "U11 白帯-55kg",
    podium: [
      first("ホサイニモハマドアリ", EBETSU),
      second("葛西 俊介", AFGB),
      third("井神 彰人", TEINE),
      third("中村 斗軌", CHIBA),
    ],
    bracket: {
      format: "tournament",
      matches: [
        match("3", "1マット3試合目", slot("井神 彰人", TEINE), slot("葛西 俊介", AFGB)),
        match("4", "1マット4試合目", slot("中村 斗軌", CHIBA), slot("ホサイニモハマドアリ", EBETSU)),
        match("8", "1マット8試合目", from("3"), from("4")),
      ],
    },
  },
  final2(
    "kids-u11-grey-41",
    "U11 灰帯-41kg",
    "1マット2試合目",
    athlete("柏田 笑玖", CHIBA),
    athlete("吉泉 羽琉", AFGB),
    athlete("柏田 笑玖", CHIBA),
    "kids",
  ),
  final2(
    "kids-u11-grey-55",
    "U11 灰帯-55kg",
    "2マット11試合目",
    athlete("水野 将太郎", AFGB),
    athlete("柏田 笑玖", CHIBA),
    athlete("柏田 笑玖", CHIBA),
    "kids",
  ),
  final2(
    "kids-white-u12-plus62",
    "白帯 U12+62kg",
    "2マット12試合目",
    athlete("和田 宗汰郎", "パラエストラ札幌"),
    athlete("マイロ クロス", CHIBA),
    athlete("マイロ クロス", CHIBA),
    "kids",
  ),
  {
    id: "kids-grey-u13-62",
    group: "kids",
    division: "gi",
    title: "灰帯 U13-62kg",
    podium: [
      first("山岸 大繕", "マルスジム"),
      second("ロスル アハマド サリム", EBETSU),
      third("菊地 良太", EBETSU),
    ],
    bracket: {
      format: "league",
      matches: [
        league("2", "2マット2試合目", athlete("菊地 良太", EBETSU), athlete("山岸 大繕", "マルスジム")),
        league(
          "6",
          "2マット6試合目",
          athlete("菊地 良太", EBETSU),
          athlete("ロスル アハマド サリム", EBETSU),
        ),
        league(
          "10",
          "2マット10試合目",
          athlete("山岸 大繕", "マルスジム"),
          athlete("ロスル アハマド サリム", EBETSU),
        ),
      ],
    },
  },
  final2(
    "kids-yellow-u13-55",
    "黄帯 U13-55kg",
    "1マット1試合目",
    athlete("桐山 泰規", EBETSU),
    athlete("室谷 旬輝", AFGB),
    athlete("室谷 旬輝", AFGB),
    "kids",
  ),
  final2(
    "kids-grey-u14-50",
    "灰帯 U14-50kg",
    "1マット12試合目",
    athlete("香川 琉成", EBETSU),
    athlete("有働 愛虎", "ELEVEN"),
    athlete("香川 琉成", EBETSU),
    "kids",
  ),
  {
    id: "kids-girls-yellow-u12-50",
    group: "kids",
    division: "gi",
    title: "女子黄帯 U12-50kg",
    podium: [
      first("新家 沙和", CHIBA),
      second("石井 沙奈", AFGB),
      third("杉山 遥香", OL),
    ],
    bracket: {
      format: "league",
      matches: [
        league("1", "2マット1試合目", athlete("杉山 遥香", OL), athlete("石井 沙奈", AFGB)),
        league("5", "2マット5試合目", athlete("杉山 遥香", OL), athlete("新家 沙和", CHIBA)),
        league("9", "2マット9試合目", athlete("石井 沙奈", AFGB), athlete("新家 沙和", CHIBA)),
      ],
    },
  },
];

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
