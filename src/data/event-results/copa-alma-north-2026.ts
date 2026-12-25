import type {
  BracketSlot,
  EventResults,
  IndividualCategory,
  LeagueMatch,
  PodiumEntry,
  ResultAthlete,
  TeamCategory,
  TeamEntry,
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

// ---- 男子Gi ジュブナイル・アダルト（大会結果 2/4） ----

const MURORAN = "パラエストラ室蘭";
const HOMIES = "HOMIES ASAHIKAWA";
const BK = "Bare Knuckles";
const GYMNA = "ギムナシオン札幌";

const giMenAdult: IndividualCategory[] = [
  final2(
    "gi-juvenile-blue-feather",
    "ジュブナイル 青帯 フェザー級",
    "2マット36試合目",
    athlete("橋本 凜之介", "ONE1"),
    athlete("室谷 一輝", AFGB),
    athlete("室谷 一輝", AFGB),
    "gi-men-adult",
  ),
  {
    id: "gi-adult-white-rooster",
    group: "gi-men-adult",
    division: "gi",
    title: "アダルト 白帯 ルースター級",
    podium: [
      first("長田弘起", MURORAN),
      second("本間 優介", MURORAN),
      third("ジェイ", CHIBA),
    ],
    bracket: {
      format: "league",
      matches: [
        league("47", "2マット47試合目", athlete("ジェイ", CHIBA), athlete("長田弘起", MURORAN)),
        league("51", "2マット51試合目", athlete("ジェイ", CHIBA), athlete("本間 優介", MURORAN)),
        league("55", "2マット55試合目", athlete("長田弘起", MURORAN), athlete("本間 優介", MURORAN)),
      ],
    },
  },
  {
    id: "gi-adult-white-light-feather",
    group: "gi-men-adult",
    division: "gi",
    title: "アダルト 白帯 ライトフェザー級",
    podium: [
      first("亀森一徹", AFGB),
      second("髙橋 直弥", "マルスジム"),
      third("池田 大晟", OL),
      third("小林 駿平", OL),
    ],
    bracket: {
      format: "tournament",
      matches: [
        match("30", "1マット30試合目", slot("池田 大晟", OL), slot("カーン・ファルザーン", CHIBA)),
        match("34", "1マット34試合目", slot("石森旭", "パラエストラ札幌"), slot("亀森一徹", AFGB)),
        match("40", "1マット40試合目", slot("鈴木心海", BK), slot("髙橋 直弥", "マルスジム")),
        match("44", "1マット44試合目", from("30"), from("34")),
        match("46", "1マット46試合目", slot("小林 駿平", OL), from("40")),
        match("50", "1マット50試合目", from("44"), from("46")),
      ],
    },
  },
  {
    id: "gi-adult-white-feather",
    group: "gi-men-adult",
    division: "gi",
    title: "アダルト 白帯 フェザー級",
    podium: [
      first("栗原 大樹", OL),
      second("相笠拓斗", OL),
      third("池野本諒", "藤柔術"),
      third("三次 亮", HOMIES),
    ],
    bracket: {
      format: "tournament",
      matches: [
        match("45", "1マット45試合目", slot("池野本諒", "藤柔術"), slot("犬飼未徠", OL)),
        match("47", "1マット47試合目", slot("栗原 大樹", OL), slot("松本昂大", "ELEVEN")),
        match("48", "1マット48試合目", slot("三次 亮", HOMIES), slot("Reynaldo Azarya", AFGB)),
        match("51", "1マット51試合目", slot("相笠拓斗", OL), from("45")),
        match("52", "1マット52試合目", from("47"), from("48")),
        match("56", "1マット56試合目", from("51"), from("52")),
      ],
    },
  },
  final2(
    "gi-adult-white-light",
    "アダルト 白帯 ライト級",
    "2マット41試合目",
    athlete("白石 大晴", "ONE1"),
    athlete("西尾友宏", "ELEVEN"),
    athlete("白石 大晴", "ONE1"),
    "gi-men-adult",
  ),
  {
    id: "gi-adult-white-middle",
    group: "gi-men-adult",
    division: "gi",
    title: "アダルト 白帯 ミドル級",
    podium: [first("石川 智弥", GYMNA), second("鈴木謙心", BK), third("本間悠聖", OL)],
    bracket: {
      format: "tournament",
      matches: [
        match("53", "1マット53試合目", slot("石川 智弥", GYMNA), slot("上野晃明", MURORAN)),
        match("54", "1マット54試合目", slot("鈴木謙心", BK), slot("本間悠聖", OL)),
        match("58", "1マット58試合目", from("53"), from("54")),
      ],
    },
  },
  {
    id: "gi-adult-white-open",
    group: "gi-men-adult",
    division: "gi",
    title: "アダルト 白帯 無差別級",
    podium: [
      first("鈴木謙心", BK),
      second("栗原 大樹", OL),
      third("小林 駿平", OL),
      third("相笠拓斗", OL),
    ],
    bracket: {
      format: "tournament",
      matches: [
        match("21", "2マット21試合目", slot("上野晃明", MURORAN), slot("小林 駿平", OL)),
        match("15", "2マット15試合目", slot("松本昂大", "ELEVEN"), slot("鈴木謙心", BK)),
        match("17", "2マット17試合目", slot("池田 大晟", OL), slot("三次 亮", HOMIES)),
        match("19", "2マット19試合目", slot("相笠拓斗", OL), slot("白石 大晴", "ONE1")),
        match("22", "2マット22試合目", slot("本間悠聖", OL), from("15")),
        match("24", "2マット24試合目", slot("栗原 大樹", OL), from("17")),
        match("27", "2マット27試合目", slot("西尾友宏", "ELEVEN"), from("19")),
        match("31", "2マット31試合目", from("21"), from("22")),
        match("33", "2マット33試合目", from("24"), from("27")),
        match("37", "2マット37試合目", from("31"), from("33")),
      ],
    },
    note: "勝敗を確認できない試合があるため、入賞者のみ掲載しています。",
    podiumOnly: true,
  },
  {
    id: "gi-adult-blue-feather",
    group: "gi-men-adult",
    division: "gi",
    title: "アダルト 青帯 フェザー級",
    podium: [first("氏家 崇晴", OL), second("尾崎 将都", AFGB), third("竹田翔", "藤柔術")],
    bracket: {
      format: "league",
      matches: [
        league("26", "1マット26試合目", athlete("氏家 崇晴", OL), athlete("竹田翔", "藤柔術")),
        league("31", "1マット31試合目", athlete("氏家 崇晴", OL), athlete("尾崎 将都", AFGB)),
        league("37", "1マット37試合目", athlete("竹田翔", "藤柔術"), athlete("尾崎 将都", AFGB)),
      ],
    },
  },
  {
    id: "gi-adult-blue-light",
    group: "gi-men-adult",
    division: "gi",
    title: "アダルト 青帯 ライト級",
    podium: [first("広橋直也", OL), second("平野巧純", OL), third("佐藤大介", MURORAN)],
    bracket: {
      format: "league",
      matches: [
        league("16", "2マット16試合目", athlete("佐藤大介", MURORAN), athlete("平野巧純", OL)),
        league("20", "2マット20試合目", athlete("佐藤大介", MURORAN), athlete("広橋直也", OL)),
        league("25", "2マット25試合目", athlete("平野巧純", OL), athlete("広橋直也", OL)),
      ],
    },
  },
  final2(
    "gi-adult-blue-middle",
    "アダルト 青帯 ミドル級",
    "1マット41試合目",
    athlete("住吉 湧冴", CHIBA),
    athlete("干場 嶺", OL),
    athlete("干場 嶺", OL),
    "gi-men-adult",
  ),
  {
    id: "gi-adult-blue-open",
    group: "gi-men-adult",
    division: "gi",
    title: "アダルト 青帯 無差別級",
    podium: [
      first("広橋直也", OL),
      second("住吉 湧冴", CHIBA),
      third("平野巧純", OL),
      third("干場 嶺", OL),
    ],
    bracket: {
      format: "tournament",
      matches: [
        match("45", "2マット45試合目", slot("氏家 崇晴", OL), slot("住吉 湧冴", CHIBA)),
        match("46", "2マット46試合目", slot("佐藤大介", MURORAN), slot("平野巧純", OL)),
        match("48", "2マット48試合目", slot("畠山拓実", CHIBA), slot("干場 嶺", OL)),
        match("52", "2マット52試合目", from("45"), from("46")),
        match("53", "2マット53試合目", slot("広橋直也", OL), from("48")),
        match("57", "2マット57試合目", from("52"), from("53")),
      ],
    },
  },
];

// ---- 男子Gi マスター（大会結果 3/4） ----

const MISMATCH_NOTE = "組み合わせ表と大会結果が一致しないため、入賞者のみ掲載しています。";

const giMenMaster: IndividualCategory[] = [
  final2(
    "gi-m1-white-middle",
    "マスター1 白帯 ミドル級",
    "1マット55試合目",
    athlete("尾坂 優斗", OL),
    athlete("高橋啓吾", AFGB),
    athlete("高橋啓吾", AFGB),
    "gi-men-master",
  ),
  final2(
    "gi-m1-white-medium-heavy",
    "マスター1 白帯 ミディアムヘビー級",
    "2マット13試合目",
    athlete("北村日", CHIBA),
    athlete("藤田 法", "ELEVEN"),
    athlete("北村日", CHIBA),
    "gi-men-master",
  ),
  final2(
    "gi-m1-white-ultra-heavy",
    "マスター1 白帯 ウルトラヘビー級",
    "1マット15試合目",
    athlete("齋藤 研", GYMNA),
    athlete("ウィトーン", CHIBA),
    athlete("ウィトーン", CHIBA),
    "gi-men-master",
  ),
  {
    id: "gi-m1-white-open",
    group: "gi-men-master",
    division: "gi",
    title: "マスター1 白帯 無差別級",
    podium: [first("高橋啓吾", AFGB), second("齋藤 研", GYMNA), third("北村日", CHIBA)],
    bracket: {
      format: "tournament",
      matches: [match("28", "2マット28試合目", slot("北村日", CHIBA), slot("齋藤 研", GYMNA))],
    },
    note: MISMATCH_NOTE,
    podiumOnly: true,
  },
  {
    id: "gi-m1-blue-light-feather",
    group: "gi-men-master",
    division: "gi",
    title: "マスター1 青帯 ライトフェザー級",
    podium: [first("竹下直生", CHIBA), second("梶原亮", GYMNA), third("高橋 光", OL)],
    bracket: {
      format: "league",
      matches: [
        league("43", "2マット43試合目", athlete("梶原亮", GYMNA), athlete("高橋 光", OL)),
        league("50", "2マット50試合目", athlete("梶原亮", GYMNA), athlete("竹下直生", CHIBA)),
        league("54", "2マット54試合目", athlete("高橋 光", OL), athlete("竹下直生", CHIBA)),
      ],
    },
  },
  {
    id: "gi-m1-blue-light",
    group: "gi-men-master",
    division: "gi",
    title: "マスター1 青帯 ライト級",
    podium: [first("畠山拓実", CHIBA), second("阿部 翼", HOMIES), third("三鍋 匡隆", OL)],
    bracket: {
      format: "league",
      matches: [
        league("19", "1マット19試合目", athlete("阿部 翼", HOMIES), athlete("畠山拓実", CHIBA)),
        league("25", "1マット25試合目", athlete("阿部 翼", HOMIES), athlete("三鍋 匡隆", OL)),
        league("29", "1マット29試合目", athlete("畠山拓実", CHIBA), athlete("三鍋 匡隆", OL)),
      ],
    },
  },
  {
    id: "gi-m1-purple-feather",
    group: "gi-men-master",
    division: "gi",
    title: "マスター1 紫帯 フェザー級",
    podium: [first("山川賢誠", "ELEVEN"), second("中村 郁哉", AFGB), third("田中啓介", OL)],
    bracket: {
      format: "league",
      matches: [
        league("32", "2マット32試合目", athlete("田中啓介", OL), athlete("中村 郁哉", AFGB)),
        league("38", "2マット38試合目", athlete("田中啓介", OL), athlete("山川賢誠", "ELEVEN")),
        league("42", "2マット42試合目", athlete("中村 郁哉", AFGB), athlete("山川賢誠", "ELEVEN")),
      ],
    },
  },
  final2(
    "gi-m1-purple-open",
    "マスター1 紫帯 無差別級",
    "1マット20試合目",
    athlete("田中啓介", OL),
    athlete("芳川栄治", "PUREBRED札幌"),
    athlete("田中啓介", OL),
    "gi-men-master",
  ),
  {
    id: "gi-m2-white-light-feather",
    group: "gi-men-master",
    division: "gi",
    title: "マスター2 白帯 ライトフェザー級",
    podium: [first("髙村 知明", "フリー"), second("後藤 雄大", "ELEVEN"), third("沼田剛志", "マルスジム")],
    bracket: {
      format: "league",
      matches: [
        league("38", "1マット38試合目", athlete("後藤 雄大", "ELEVEN"), athlete("髙村 知明", "フリー")),
        league("42", "1マット42試合目", athlete("後藤 雄大", "ELEVEN"), athlete("沼田剛志", "マルスジム")),
        league("49", "1マット49試合目", athlete("髙村 知明", "フリー"), athlete("沼田剛志", "マルスジム")),
      ],
    },
  },
  final2(
    "gi-m2-white-feather",
    "マスター2 白帯 フェザー級",
    "1マット36試合目",
    athlete("小林 敬二朗", OL),
    athlete("水口遼人", "ARMSジム"),
    athlete("水口遼人", "ARMSジム"),
    "gi-men-master",
  ),
  {
    id: "gi-m2-white-light",
    group: "gi-men-master",
    division: "gi",
    title: "マスター2 白帯 ライト級",
    podium: [
      first("曳田 剛", "ALMA FIGHT GYM BASE ROSA"),
      second("舘村 立", HOMIES),
      third("伊藤 寛人", OL),
      third("立野太基", "ONE1"),
    ],
    bracket: {
      format: "tournament",
      matches: [
        match("35", "2マット35試合目", slot("曳田 剛", "ALMA FIGHT GYM BASE ROSA"), slot("山石義明", "フリー")),
        match("39", "2マット39試合目", slot("伊藤 寛人", OL), slot("舘村 立", HOMIES)),
        match("40", "2マット40試合目", slot("立野太基", "ONE1"), from("35")),
        match("44", "2マット44試合目", from("39"), from("40")),
      ],
    },
  },
  {
    id: "gi-m2-white-open",
    group: "gi-men-master",
    division: "gi",
    title: "マスター2 白帯 無差別級",
    podium: [
      first("ウィトーン", CHIBA),
      second("工藤 一彦", "ELEVEN"),
      third("舘村 立", HOMIES),
      third("立野太基", "ONE1"),
    ],
    bracket: {
      format: "tournament",
      matches: [
        match("23", "1マット23試合目", slot("髙村 知明", "フリー"), slot("舘村 立", HOMIES)),
        match("24", "1マット24試合目", slot("ウィトーン", CHIBA), slot("曳田 剛", "ALMA FIGHT GYM BASE ROSA")),
        match("27", "1マット27試合目", slot("伊藤 寛人", OL), from("23")),
        match("28", "1マット28試合目", slot("立野太基", "ONE1"), from("24")),
        match("32", "1マット32試合目", from("27"), from("28")),
      ],
    },
    note: MISMATCH_NOTE,
    podiumOnly: true,
  },
  {
    id: "gi-m3-white-feather",
    group: "gi-men-master",
    division: "gi",
    title: "マスター3 白帯 フェザー級",
    podium: [first("深澤 孝介", AFGB), second("安達 一城", OL), third("山口保弘", "ELEVEN")],
    bracket: {
      format: "league",
      matches: [
        league("14", "1マット14試合目", athlete("安達 一城", OL), athlete("深澤 孝介", AFGB)),
        league("18", "1マット18試合目", athlete("安達 一城", OL), athlete("山口保弘", "ELEVEN")),
        league("22", "1マット22試合目", athlete("深澤 孝介", AFGB), athlete("山口保弘", "ELEVEN")),
      ],
    },
  },
  {
    id: "gi-m3-blue-light",
    group: "gi-men-master",
    division: "gi",
    title: "マスター3 青帯 ライト級",
    podium: [first("鈴木 俊理", CHIBA), second("遠藤 敦", HOMIES), third("湯浅 良介", OL)],
    bracket: {
      format: "league",
      matches: [
        league("35", "1マット35試合目", athlete("遠藤 敦", HOMIES), athlete("鈴木 俊理", CHIBA)),
        league("39", "1マット39試合目", athlete("遠藤 敦", HOMIES), athlete("湯浅 良介", OL)),
        league("43", "1マット43試合目", athlete("鈴木 俊理", CHIBA), athlete("湯浅 良介", OL)),
      ],
    },
  },
  {
    id: "gi-m4-white-light-feather",
    group: "gi-men-master",
    division: "gi",
    title: "マスター4 白帯 ライトフェザー級",
    podium: [first("赤川 真人", AFGB), second("中村 昌嗣", CHIBA), third("青木 健", AFGB)],
    bracket: {
      format: "league",
      matches: [
        league("14", "2マット14試合目", athlete("青木 健", AFGB), athlete("赤川 真人", AFGB)),
        league("18", "2マット18試合目", athlete("青木 健", AFGB), athlete("中村 昌嗣", CHIBA)),
        league("23", "2マット23試合目", athlete("赤川 真人", AFGB), athlete("中村 昌嗣", CHIBA)),
      ],
    },
  },
];

// ---- 女子Gi・男子No-Gi（大会結果 4/4） ----

const giWomen: IndividualCategory[] = [
  {
    id: "gi-women-adult-white-rooster",
    group: "gi-women",
    division: "gi",
    title: "女子Gi アダルト 白帯 ルースター級",
    podium: [first("岡本陽菜", AFGB), second("香川 さくら", EBETSU), third("山本ゆあ", CHIBA)],
    bracket: {
      format: "league",
      matches: [
        league("26", "2マット26試合目", athlete("岡本陽菜", AFGB), athlete("香川 さくら", EBETSU)),
        league("30", "2マット30試合目", athlete("岡本陽菜", AFGB), athlete("山本ゆあ", CHIBA)),
        league("34", "2マット34試合目", athlete("香川 さくら", EBETSU), athlete("山本ゆあ", CHIBA)),
      ],
    },
  },
  {
    id: "gi-women-m5-white-light-feather",
    group: "gi-women",
    division: "gi",
    title: "女子Gi マスター5 白帯 ライトフェザー級",
    podium: [first("杉原 綾子", OL)],
    bracket: {
      format: "tournament",
      matches: [match("56", "2マット56試合目", slot("杉原 綾子", OL), slot("舘 文恵", AFGB))],
    },
    note: "大会結果には優勝者のみが記載されているため、入賞者のみ掲載しています。",
    podiumOnly: true,
  },
];

const nogiMen: IndividualCategory[] = [
  final2(
    "nogi-beginner-light",
    "男子No-Gi ビギナー ライト級",
    "2マット58試合目",
    athlete("春日 俊彦", "ELEVEN"),
    athlete("舘村 立", HOMIES),
    athlete("舘村 立", HOMIES),
    "nogi-men",
    "nogi",
  ),
  final2(
    "nogi-beginner-open",
    "男子No-Gi ビギナー 無差別級",
    "2マット49試合目",
    athlete("春日 俊彦", "ELEVEN"),
    athlete("齋藤 研", GYMNA),
    athlete("齋藤 研", GYMNA),
    "nogi-men",
    "nogi",
  ),
  {
    id: "nogi-advance-feather",
    group: "nogi-men",
    division: "nogi",
    title: "男子No-Gi アドバンス フェザー級",
    podium: [
      first("亀松 寛都", "フリー"),
      second("尾崎 将都", AFGB),
      third("梶原亮", GYMNA),
      third("中村 郁哉", AFGB),
    ],
    bracket: {
      format: "tournament",
      matches: [
        match("16", "1マット16試合目", slot("梶原亮", GYMNA), slot("尾崎 将都", AFGB)),
        match("17", "1マット17試合目", slot("亀松 寛都", "フリー"), slot("中村 郁哉", AFGB)),
        match("21", "1マット21試合目", from("16"), from("17")),
      ],
    },
  },
  final2(
    "nogi-advance-open",
    "男子No-Gi アドバンス 無差別級",
    "1マット33試合目",
    athlete("亀松 寛都", "フリー"),
    athlete("藤根 光一朗", "diario"),
    athlete("藤根 光一朗", "diario"),
    "nogi-men",
    "nogi",
  ),
];

// ---- 団体戦（対戦表 S__61407245、結果 4/4） ----

const TEAM_NOTE = "※メンバーはエントリー記載順。個人の対戦順を示すものではありません。";

const team = (name: string, members: string[]): TeamEntry => ({ name, members });

const TEIHEN = team("底辺柔術", ["中村 郁哉", "石塚 理", "三上 亮", "相澤 康太"]);
const CHONBO = team("チームチョンボ", ["山本 晃平", "中山 蓮", "中地 峻", "加藤 雅之"]);
const T4 = team("Tの4乗", ["久松 智徳", "山崎 達哉", "冨樫 輝樹", "須藤 民篤"]);

const teams: TeamCategory[] = [
  {
    id: "team-nogi-men-advance",
    title: "男子 NO-GI アドバンス",
    matches: [
      { id: "1", label: "第1試合", teams: [TEIHEN, CHONBO], winner: 0 },
      { id: "3", label: "第3試合", teams: [TEIHEN, T4], winner: 1 },
      { id: "5", label: "第5試合", teams: [CHONBO, T4], winner: 1 },
    ],
    podium: [
      { place: 1, team: "Tの4乗" },
      { place: 2, team: "底辺柔術" },
      { place: 3, team: "チームチョンボ" },
    ],
    note: TEAM_NOTE,
  },
  {
    id: "team-gi-men-advance",
    title: "男子 GI アドバンス",
    matches: [
      {
        id: "2",
        label: "第2試合",
        teams: [
          team("チームオクトパス", ["堀内 智行", "冨谷 健", "青木 健", "高嶺 芙由葵"]),
          team("F4", ["小林 和哉", "小暮 昌平", "三条 淳一", "遠藤 睦月"]),
        ],
        winner: 1,
      },
    ],
    podium: [
      { place: 1, team: "F4" },
      { place: 2, team: "チームオクトパス" },
    ],
    note: TEAM_NOTE,
  },
  {
    id: "team-gi-men-expert",
    title: "男子 GI エキスパート",
    matches: [
      {
        id: "6",
        label: "第6試合",
        teams: [
          team("SHOW-ROLL", ["高田 亮輔", "阿部 圭祐", "佐藤 誠", "武村 富士夫"]),
          team("ちいかわ", ["田中 衛", "板 棟加通", "小野 慎平", "若原 慧"]),
        ],
        winner: 1,
      },
    ],
    podium: [
      { place: 1, team: "ちいかわ" },
      { place: 2, team: "SHOW-ROLL" },
    ],
    note: TEAM_NOTE,
  },
  {
    id: "team-gi-women-advance",
    title: "女子 GI アドバンス",
    matches: [
      {
        id: "4",
        label: "第4試合",
        teams: [
          team("オーバーリミット婦人部", ["小林 七海", "鴨田 育子", "坂本 佳江", "井伊 亜沙子"]),
          team("ALMA婦人部", ["葛西 里美", "有働 友里", "橘井 千登世", "石塚 成美"]),
        ],
        winner: 1,
      },
    ],
    podium: [
      { place: 1, team: "ALMA婦人部" },
      { place: 2, team: "オーバーリミット婦人部" },
    ],
    note: TEAM_NOTE,
  },
  {
    id: "team-kids",
    title: "キッズ",
    matches: [
      {
        id: "7",
        label: "第7試合",
        teams: [
          team("マルス ちびキッズ", ["三橋 結心", "田丸 りょうた", "黒田 桜羽", "打越 夢瑠"]),
          team("AFG BUBS", ["石塚 栄輝", "橘井 麻央", "石塚 京輝", "進藤 虹輝"]),
        ],
        winner: 0,
      },
    ],
    podium: [
      { place: 1, team: "マルス ちびキッズ" },
      { place: 2, team: "AFG BUBS" },
    ],
    note: TEAM_NOTE,
  },
  {
    id: "team-youth",
    title: "ユース",
    matches: [
      {
        id: "8",
        label: "第8試合",
        teams: [
          team("マルス マザコンキッズ", ["三橋 彩", "黒田 彩羽", "打越 夢羽斗", "高間 舜仁"]),
          team("AFG BONDS", ["野口 真凪翔", "室谷 春輝", "水野 将太郎", "橘井 爽"]),
        ],
        winner: 0,
      },
    ],
    podium: [
      { place: 1, team: "マルス マザコンキッズ" },
      { place: 2, team: "AFG BONDS" },
    ],
    note: TEAM_NOTE,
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
  individual: [...kids, ...giMenAdult, ...giMenMaster, ...giWomen, ...nogiMen],
  teams,
  footnote: "個人戦47カテゴリー・団体戦6カテゴリー（欠場者を除く）",
};
