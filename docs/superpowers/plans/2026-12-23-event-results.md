# 大会の対戦表・結果ページ 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** COPA ALMA NORTH 2026 の対戦カード・勝敗（確定できるものだけ）・入賞者を `/events/[eventId]/results` で公開する。

**Architecture:** 画像から読み取った結果を TypeScript のデータファイル（`src/data/event-results/`）に持つ。勝敗の判定と整合性チェックは副作用のない関数（`src/lib/event-results/`）にまとめ、Node.js 標準のテスト機能で検証する。ページはサーバーコンポーネントでデータファイルを読んで描画し、データベースは使わない。

**Tech Stack:** Next.js 16（App Router）/ React 19 / Tailwind CSS 4 / TypeScript / `node --test`（Node 22.20 の型除去機能で `.ts` を直接読み込む）

**Spec:** `docs/superpowers/specs/2026-12-23-event-results-design.md`

## Global Constraints

- 新しいライブラリは追加しない（テストは `node:test` と `node:assert/strict`）。
- `src/lib/event-results/` と `src/data/event-results/` の `.ts` は、実行時の import を持たない（`import type` だけにする）。`node --test` が拡張子なしの import を解決できないため。
- テストは `tests/event-results/*.test.mjs` に置き、`.ts` を `../../src/...ts` のように拡張子付きで import する。
- 推測で勝者を表示しない。リーグ戦（個人戦）の勝者は記録しない。
- 所属名は大会結果の画像の表記にそろえる。「なし」「フリー」は「フリー」。
- 見た目はエントリーリスト（`src/features/events/public-entry-list.tsx`）の配色・角丸・余白に合わせる。トーナメントの山の図は使わず、回戦ごとの縦の一覧にする。横スクロールを起こさない。
- 元画像（`C:\Users\kenzo\Desktop\copa-results-images\images\`）はリポジトリに入れない。
- 既存ページ（大会情報・エントリーリスト・申込）の動作を変えない。
- Next.js のコードを書く前に `node_modules/next/dist/docs/01-app/` の該当ガイド（layouts-and-pages、linking-and-navigating）を読む。`params` は Promise（既存の `entry-list/page.tsx` と同じ書き方）。
- 本番への反映（main へのマージ・push）はユーザーの承認後。

## Review Focus

1. **人数が多く、入賞者から勝者をたどれない試合**（例: 16 名トーナメントの 1 回戦）は「勝敗記録なし」になること。→ Task 1 のテスト `16名では1回戦の勝者がnull`。
2. **組み合わせ表と大会結果が食い違うカテゴリー**（欠場・当日変更）は、勝者を一切付けずに問題として報告されること。→ Task 1 のテスト `優勝者が組み合わせにいない場合は全試合null`。
3. **シード（1 回戦なし）の選手**がいるトーナメントで、回戦名がずれないこと。→ Task 1 のテスト `回戦名`。
4. **所属の表記ゆれ**がデータに残っていないこと。→ Task 2 の `所属は GYMS の一覧に含まれる`。
5. **結果データがない大会**では、リンクが出ず、URL を直接開くと 404 になること。→ Task 6 の確認手順。

---

## ファイル構成

| ファイル | 役割 |
|---|---|
| `src/lib/event-results/types.ts` | データの型 |
| `src/lib/event-results/resolve-tournament.ts` | トーナメントの勝者確定・回戦名 |
| `src/lib/event-results/validate.ts` | データの整合性チェック |
| `src/data/event-results/gyms.ts` | 所属名の正式表記の一覧 |
| `src/data/event-results/copa-alma-north-2026.ts` | NORTH 2026 の結果データ |
| `src/data/event-results/index.ts` | eventId からデータを引く |
| `src/data/event-results/event-ids.ts` | 結果データがある eventId の一覧（大会情報ページのリンク用。データ本体をブラウザに送らないため分ける） |
| `src/features/events/public-event-results.tsx` | 結果ページの表示 |
| `src/app/(public)/events/[eventId]/results/page.tsx` | ページ |
| `tests/event-results/*.test.mjs` | テスト |
| `package.json` | `"test": "node --test tests/"` を追加 |

---

### Task 1: 型とトーナメントの勝者確定

**Files:**
- Create: `src/lib/event-results/types.ts`
- Create: `src/lib/event-results/resolve-tournament.ts`
- Create: `tests/event-results/resolve-tournament.test.mjs`
- Modify: `package.json`（scripts に `"test": "node --test tests/"`）

**Interfaces:**
- Produces（types.ts）:
  ```ts
  export type ResultAthlete = { name: string; gym: string };
  export type Place = 1 | 2 | 3;
  export type PodiumEntry = { place: Place; athlete: ResultAthlete };
  export type BracketSlot = { athlete: ResultAthlete } | { fromMatch: string };
  export type TournamentMatch = { id: string; label: string; slots: [BracketSlot, BracketSlot] }; // label 例: "1マット30試合目"
  export type LeagueMatch = { id: string; label: string; athletes: [ResultAthlete, ResultAthlete] };
  export type CategoryBracket =
    | { format: "tournament"; matches: TournamentMatch[] }
    | { format: "league"; matches: LeagueMatch[] }
    | { format: "single" }   // エントリー 1 名で試合なし
    | { format: "missing" }; // 組み合わせ表の画像がない
  export type ResultGroupId = "kids" | "gi-men-adult" | "gi-men-master" | "gi-women" | "nogi-men";
  export type IndividualCategory = {
    id: string; group: ResultGroupId; division: "gi" | "nogi";
    title: string;           // 大会結果の表記。例: "アダルト 白帯 フェザー級"
    podium: PodiumEntry[];
    bracket: CategoryBracket;
    note?: string;           // 食い違い・欠場などの注記（画面に表示する）
  };
  export type TeamEntry = { name: string; members: string[] };
  export type TeamMatch = { id: string; label: string; teams: [TeamEntry, TeamEntry]; winner: 0 | 1 | null };
  export type TeamCategory = { id: string; title: string; matches: TeamMatch[]; podium: { place: Place; team: string }[]; note?: string };
  export type EventResults = {
    eventId: string; eventTitle: string;
    groups: { id: ResultGroupId; label: string }[];
    individual: IndividualCategory[];
    teams: TeamCategory[];
    footnote?: string;
  };
  ```
- Produces（resolve-tournament.ts）:
  ```ts
  export type ResolvedTournament = {
    winners: Record<string, ResultAthlete | null>;          // matchId → 勝者（確定しない場合 null）
    rounds: { label: string; matchIds: string[] }[];       // 表示順。最後が "決勝"
    problems: string[];                                     // 食い違いの説明（空なら整合）
  };
  export function resolveTournament(matches: TournamentMatch[], podium: PodiumEntry[]): ResolvedTournament;
  ```

- [ ] **Step 1: 失敗するテストを書く**（`tests/event-results/resolve-tournament.test.mjs`）

  テスト用データは、アダルト白帯フェザー級（7 名）をそのまま使う:
  45: 池野 vs 犬飼 / 47: 栗原 vs 松本 / 48: 三次 vs Reynaldo / 51: 相笠 vs 45勝者 / 52: 47勝者 vs 48勝者 / 56: 51勝者 vs 52勝者。
  入賞: 1 栗原、2 相笠、3 池野、3 三次。

  - `7名で全試合の勝者が確定する`: winners が 45=池野, 47=栗原, 48=三次, 51=相笠, 52=栗原, 56=栗原、problems は `[]`。
  - `回戦名`: rounds が `[{label:"1回戦",matchIds:["45","47","48"]},{label:"準決勝",matchIds:["51","52"]},{label:"決勝",matchIds:["56"]}]`。回戦は「決勝からの距離」で決め、決勝=決勝、1 つ前=準決勝、それより前は先頭から 1回戦・2回戦…。
  - `2名は決勝だけ`: 1 試合・入賞 1/2 で winners が優勝者、rounds が `[{label:"決勝",...}]`。
  - `16名では1回戦の勝者がnull`: 16 名の完全なトーナメント（8+4+2+1 試合）で、準々決勝の勝者は確定し、1 回戦 8 試合はすべて null。problems は `[]`。
  - `優勝者が組み合わせにいない場合は全試合null`: 入賞者に組み合わせ表にいない名前を入れると、winners はすべて null、problems の長さが 1 以上。
  - `準優勝と優勝が同じ側の山にいる場合は全試合null`: problems の長さが 1 以上。

- [ ] **Step 2: 失敗を確認する**

  Run: `node --test tests/`
  Expected: FAIL（`resolve-tournament.ts` が見つからない）

- [ ] **Step 3: `types.ts` と `resolveTournament` を実装する**

  選手の同一性は `name` で判定する（カテゴリー内で名前は重複しない）。手順:
  ```
  決勝 = どの試合の fromMatch からも参照されていない試合（ちょうど 1 つでなければ problem）
  subtree(m) = 試合 m の山に含まれる選手名の集合（slot の athlete と fromMatch 先の subtree の和）
  winner(決勝)=優勝, loser(決勝)=準優勝
  ある試合 m の winner と loser が分かっているとき、m の各 slot について:
    athlete の slot → その選手が winner/loser のどちらかと一致すること（違えば problem）
    fromMatch f の slot → {winner, loser} のうち subtree(f) に含まれる方が winner(f)
                         （ちょうど 1 人でなければ problem）
  loser(f) は、f が決勝の直前の試合のとき「subtree(f) に含まれる 3 位の選手」（ちょうど 1 人なら確定）。
  それ以外は loser 不明 → f の下の試合の winner は null のまま。
  problems が 1 つでもあれば winners をすべて null にして返す。
  ```

- [ ] **Step 4: テストが通ることを確認する**

  Run: `node --test tests/`
  Expected: PASS（6 件）

- [ ] **Step 5: コミット**

  ```bash
  git add src/lib/event-results tests/event-results package.json
  git commit -m "大会結果の型と、入賞者からトーナメントの勝者を確定する処理を追加する"
  ```

---

### Task 2: 整合性チェックとデータの入れ物

**Files:**
- Create: `src/lib/event-results/validate.ts`
- Create: `src/data/event-results/gyms.ts`
- Create: `src/data/event-results/copa-alma-north-2026.ts`（キッズ 1 カテゴリーだけ入れた状態）
- Create: `src/data/event-results/index.ts`, `src/data/event-results/event-ids.ts`
- Create: `tests/event-results/validate.test.mjs`, `tests/event-results/north-2026-data.test.mjs`

**Interfaces:**
- Consumes: Task 1 の型と `resolveTournament`（validate.ts からは `import type` できないため、`validateEventResults` は resolver の結果を引数で受け取らず、テスト側で両方を呼ぶ）
- Produces:
  ```ts
  // validate.ts
  export function validateEventResults(results: EventResults, gyms: readonly string[]): string[]; // 問題の一覧（空なら OK）
  // gyms.ts
  export const GYMS: readonly string[];
  // copa-alma-north-2026.ts
  export const copaAlmaNorth2026: EventResults;   // eventId: "ojlChq1xqZq1k2PAWQSr", eventTitle: "COPA ALMA NORTH 2026"
  // event-ids.ts
  export const EVENT_IDS_WITH_RESULTS: readonly string[]; // ["ojlChq1xqZq1k2PAWQSr"]
  // index.ts（Next.js 側専用。@/ の import 可）
  export function getEventResults(eventId: string): EventResults | null;
  ```

- [ ] **Step 1: 失敗するテストを書く**

  `validate.test.mjs`（小さな手作りデータで）:
  - `所属は GYMS の一覧に含まれる`: 入賞者・試合の選手・podium の所属が GYMS にないと、問題文に選手名と所属名が入る。
  - `カテゴリー id の重複を検出する`
  - `リーグ戦の選手は入賞者と組み合わせで一致する`: 入賞者がリーグの選手にいないと問題になる。
  - `団体戦の winner が null 以外なら優勝・準優勝と矛盾しない`: 決勝相当の試合（1 試合だけのカテゴリー）で winner の team が優勝でないと問題になる。

  `north-2026-data.test.mjs`（本番データ）:
  - `validateEventResults(copaAlmaNorth2026, GYMS)` が `[]`。
  - すべての tournament カテゴリーで `resolveTournament(...).problems` が `[]`。ただし `note` を持つカテゴリーは除外し、その一覧を `t.diagnostic` で出力する。
  - `EVENT_IDS_WITH_RESULTS` に `copaAlmaNorth2026.eventId` が含まれる。

- [ ] **Step 2: 失敗を確認する** — Run: `node --test tests/` / Expected: FAIL

- [ ] **Step 3: 実装する**
  - `GYMS` は大会結果の画像の表記で作る（例: "ALMA FIGHT GYM BASE", "ALMA FIGHT GYM BASE ROSA", "オーバーリミット札幌", "千羽柔術", "江別柔術", "ギムナシオン札幌", "パラエストラ札幌", "パラエストラ室蘭", "HOMIES ASAHIKAWA", "ELEVEN", "ONE1", "マルスジム", "Bare Knuckles", "藤柔術", "diario", "PUREBRED札幌", "ARMSジム", "CORE QUEST KUSHIRO", "ブラジリアン柔術 手稲キッズクラブ", "江別道場", "フリー"）。データ入力で新しい正式表記が見つかれば追加する。
    - 注意: キッズ白帯U9-30kgの「オーバーリミット」と「オーバーリミット札幌」は同じジムとして「オーバーリミット札幌」に統一する。
  - データファイルには、まずキッズ「黄帯 U13-55kg」（2 名・1マット1試合目・室谷 旬輝 優勝／桐山 泰規 準優勝）だけを入れる。
  - `groups` の順と表示名: kids「キッズ柔術」, gi-men-adult「男子Gi ジュブナイル・アダルト」, gi-men-master「男子Gi マスター」, gi-women「女子Gi」, nogi-men「男子No-Gi」。

- [ ] **Step 4: 通ることを確認する** — Run: `node --test tests/` / Expected: PASS

- [ ] **Step 5: コミット** — `git commit -m "大会結果データの入れ物と整合性チェックを追加する"`

---

### Task 3〜5: データ入力

画像フォルダ: `C:\Users\kenzo\Desktop\copa-results-images\images\`（25 枚。すべて開いて読む）。
カテゴリー名・入賞者は大会結果（`S__61407241`〜`S__61407244`）、対戦カードと試合番号は組み合わせ表の画像から取る。

各 Task 共通の手順:
- [ ] **Step 1:** 担当カテゴリーを `copaAlmaNorth2026.individual`（または `teams`）に追加する。並び順は大会結果の画像の順（左列→右列）。
- [ ] **Step 2:** `node --test tests/` を実行し、PASS を確認する。FAIL の場合は読み取りを見直す。読み直しても組み合わせ表と大会結果が一致しないカテゴリーは、`bracket` はそのまま残し、`note` に事実（例: 「組み合わせ表と大会結果の選手が一致しないため、試合ごとの勝敗は掲載していません」）を書く。
- [ ] **Step 3:** 読み取りに自信がない文字（似た漢字・外国の名前）を、`docs/superpowers/plans/2026-12-23-event-results-review.md`（Task 7 で使う確認リスト）に「カテゴリー／画像ファイル名／読み取った文字／迷った点」で追記する。
- [ ] **Step 4:** コミット。

| Task | 担当 | カテゴリー数 |
|---|---|---|
| 3 | キッズ柔術（大会結果 1/4） | 17 |
| 4 | 男子Gi ジュブナイル・アダルト（2/4）、男子Gi マスター（3/4） | 13 + 17 |
| 5 | 女子Gi、男子No-Gi（4/4）、団体戦 6 カテゴリー | 2 + 5 + 6 |

補足:
- リーグ戦は `format: "league"`。勝者は持たない。
- 入賞者が 1 名だけのカテゴリー（例: 女子Gi マスター5 白帯 ライトフェザー級）は `format: "single"`。
- 組み合わせ表の画像が見つからないカテゴリーは `format: "missing"`、確認リストにも記載する。
- 団体戦: 対戦カードとメンバーは `S__61407245`。勝者は大会結果 4/4 の順位と注記（「Tの4乗 2勝／底辺柔術 1勝1敗／チームチョンボ 2敗」）から決める。団体戦の個人の対戦順は資料にないため、メンバーは一覧で表示する（注記「※メンバーはエントリー記載順」を `note` に入れる）。
- `footnote`: 「個人戦47カテゴリー・団体戦6カテゴリー（欠場者を除く）」。
- Task 5 の最後で、個人戦のカテゴリー数が 47 であることを `north-2026-data.test.mjs` に追加して確認する。

---

### Task 6: 結果ページと大会情報ページのリンク

**Files:**
- Create: `src/features/events/public-event-results.tsx`
- Modify: `src/features/events/index.ts`（export を追加）
- Create: `src/app/(public)/events/[eventId]/results/page.tsx`
- Modify: `src/features/events/public-event-detail.tsx:293-300` と `:483-500`（エントリーリストのリンクの隣に「対戦表・結果」を追加。`EVENT_IDS_WITH_RESULTS.includes(event.id)` のときだけ表示）
- Modify: `src/components/public-navigation.tsx`（`getBreadcrumbs` に `/results` のとき「対戦表・結果」、`getBackLink` に `/results` のとき「大会情報へ戻る」）

**Interfaces:**
- Consumes: `getEventResults`, `resolveTournament`, `EVENT_IDS_WITH_RESULTS`, 型一式
- Produces: `export function PublicEventResultsView({ results }: { results: EventResults }): JSX.Element`

- [ ] **Step 1: ページを作る**
  - `page.tsx`: `getEventResults(eventId)` が null なら `notFound()`。`metadata.title` は「対戦表・結果」。データは固定なので `force-dynamic` は付けない。
  - 表示（エントリーリストと同じカードの見た目）:
    - 上部: 大会名、「個人戦」「団体戦」と各区分（groups）へのページ内リンク。
    - 区分ごとの見出し → カテゴリーカード。
    - カード: 見出し（Gi / No-Gi のバッジ、title、人数）、形式（勝ち抜き戦／総当たりリーグ戦／試合なし）、入賞者（優勝・準優勝・3位の順。優勝は金色）、試合一覧。
    - トーナメント: `resolveTournament` の rounds ごとに見出し（1回戦・準決勝・決勝）→ 試合ごとに「試合番号」「選手A vs 選手B（所属）」。勝者は太字＋●、敗者は灰色。winner が null の試合は末尾に小さく「勝敗記録なし」。`fromMatch` の slot は、勝者が確定していれば選手名、未確定なら「（◯試合目の勝者）」。
    - リーグ: 試合一覧（勝者表示なし）＋「順位は入賞者欄をご覧ください」。
    - `missing`: 「組み合わせ表の掲載はありません」。`note` があれば注記として表示。
    - 団体戦: 試合ごとに両チーム名と VS、勝ったチームに●、メンバーは各チームの下に並べる。カテゴリーごとに順位を表示。
    - footnote を最下部に表示。
  - 375px 幅で横スクロールが出ないこと（長い名前・所属は折り返す）。

- [ ] **Step 2: 確認する**
  - Run: `npx tsc --noEmit` / Expected: エラーなし
  - Run: `npx eslint src/features/events src/app/(public)/events src/components/public-navigation.tsx src/lib/event-results src/data/event-results` / Expected: エラーなし
  - Run: `npm run build` / Expected: 成功し、`/events/[eventId]/results` がルート一覧に出る
  - `npm run local:app`（ローカル環境）で `/events/ojlChq1xqZq1k2PAWQSr/results` を開き、PC 幅と 375px 幅で表示を確認する。存在しない eventId の `/results` が 404 になることも確認する。ローカルで大会情報ページを開けない場合は、そのことを報告する。

- [ ] **Step 3: コミット** — `git commit -m "大会の対戦表・結果ページを追加し、大会情報ページからリンクする"`

---

### Task 7: 公開前の確認リストを仕上げる

**Files:**
- Modify: `docs/superpowers/plans/2026-12-23-event-results-review.md`

- [ ] **Step 1:** 確認リストに次をまとめる: 読み取りに自信がない文字／勝者を確定できなかったトーナメントの試合数と理由／`note` を付けたカテゴリー／`missing` のカテゴリー（画像 2 枚不足の可能性）／統一した所属名の対応表（元の表記 → 統一後）。
- [ ] **Step 2:** `node --test tests/` と `npm run build` を再実行し、PASS と成功を確認する。
- [ ] **Step 3:** コミットし、ユーザーに確認リストを渡す。本番反映（push・PR・マージ）はユーザーの承認後。
