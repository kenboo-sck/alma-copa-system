import type { BracketLayout } from "@/lib/event-results/bracket-layout";
import type { ResultAthlete, TournamentMatch } from "@/lib/event-results/types";

// PC・タブレット用のトーナメント表。左端に選手、右へ勝ち上がり、右端が決勝。
// 線は SVG、文字は HTML で重ねる（文字の折り返しを HTML に任せるため）。

const ENTRY_WIDTH = 224;
// 勝者欄に全角11文字ほどが1行で収まる幅（今回のデータで一番長い名前は10文字）。
const COLUMN_WIDTH = 176;
const ROW_HEIGHT = 56;
const HEADER_HEIGHT = 32;
// 各列の左端から、線が縦に折れる位置まで。
const JUNCTION_OFFSET = 18;
const LINE_GOLD = "#d6ad45";
const LINE_GRAY = "rgba(255,255,255,0.18)";

type PublicEventBracketProps = {
  layout: BracketLayout;
  matches: TournamentMatch[];
  // 勝者が確定しない試合は null。
  winnerOf: (matchId: string) => ResultAthlete | null;
};

function columnLabel(column: number, columns: number) {
  const distance = columns - column;
  if (distance === 0) {
    return "決勝";
  }
  if (distance === 1) {
    return "準決勝";
  }
  return `${column}回戦`;
}

export function PublicEventBracket({ layout, matches, winnerOf }: PublicEventBracketProps) {
  const width = ENTRY_WIDTH + layout.columns * COLUMN_WIDTH;
  const height = HEADER_HEIGHT + layout.rows * ROW_HEIGHT;
  const columnLeft = (column: number) => ENTRY_WIDTH + (column - 1) * COLUMN_WIDTH;
  const yOf = (y: number) => HEADER_HEIGHT + y * ROW_HEIGHT;
  const junctionOf = (column: number) => columnLeft(column) + JUNCTION_OFFSET;
  // 名前の下の線の右端。次の試合の分かれ目（縦線）までまっすぐ伸ばし、
  // 線の色が変わるのを必ず角にする。決勝の勝者だけは列の右端まで。
  const lineEnd = (column: number) =>
    column >= layout.columns ? columnLeft(column) + COLUMN_WIDTH - 8 : junctionOf(column + 1);
  // 枠の線の出どころ。選手は名前の下（左端）から、勝ち上がりは前の試合の線の右端から。
  const sourceStart = (column: number) => (column === 0 ? 0 : lineEnd(column));

  const matchById = new Map(matches.map((match) => [match.id, match]));
  // 選手の最初の試合（選手欄の文字を、負けた選手だけ灰色にするため）。
  const firstMatchOf = new Map<string, string>();
  for (const match of matches) {
    for (const slot of match.slots) {
      if ("athlete" in slot) {
        firstMatchOf.set(slot.athlete.name, match.id);
      }
    }
  }

  const grayPaths: string[] = [];
  const goldPaths: string[] = [];
  for (const item of layout.matches) {
    const match = matchById.get(item.id);
    if (!match) {
      continue;
    }
    const winner = winnerOf(item.id);
    const junction = junctionOf(item.column);
    const y = yOf(item.y);
    match.slots.forEach((slot, index) => {
      const slotAthlete = "athlete" in slot ? slot.athlete : winnerOf(slot.fromMatch);
      const fromWinner = winner !== null && slotAthlete?.name === winner.name;
      const path = `M ${sourceStart(item.slotColumns[index])} ${yOf(item.slotYs[index])} H ${junction} V ${y}`;
      (fromWinner ? goldPaths : grayPaths).push(path);
    });
    const winnerLine = `M ${junction} ${y} H ${lineEnd(item.column)}`;
    (winner ? goldPaths : grayPaths).push(winnerLine);
  }

  return (
    <div className="overflow-x-auto border-t border-white/[0.06] px-4 py-4 sm:px-5">
      <div className="relative" style={{ width, height }}>
        <svg
          className="absolute inset-0"
          width={width}
          height={height}
          aria-hidden="true"
          fill="none"
        >
          {grayPaths.map((d, index) => (
            <path key={`g-${index}`} d={d} stroke={LINE_GRAY} strokeWidth={1.5} />
          ))}
          {goldPaths.map((d, index) => (
            <path key={`w-${index}`} d={d} stroke={LINE_GOLD} strokeWidth={2} />
          ))}
        </svg>

        <p
          className="absolute top-0 text-[0.7rem] font-bold tracking-[0.12em] text-zinc-500"
          style={{ left: 0 }}
        >
          選手
        </p>
        {Array.from({ length: layout.columns }, (_, index) => index + 1).map((column) => (
          <p
            key={column}
            className="absolute top-0 text-[0.7rem] font-bold tracking-[0.12em] text-alma-gold/90"
            style={{ left: columnLeft(column) + JUNCTION_OFFSET + 6 }}
          >
            {columnLabel(column, layout.columns)}
          </p>
        ))}

        {layout.entries.map((entry) => {
          const firstMatch = firstMatchOf.get(entry.athlete.name);
          const firstWinner = firstMatch ? winnerOf(firstMatch) : null;
          const lost = firstWinner !== null && firstWinner.name !== entry.athlete.name;
          const y = yOf(entry.row + 0.5);
          return (
            <div key={entry.row}>
              <p
                className={`absolute break-words text-sm font-bold leading-5 ${
                  lost ? "text-zinc-500" : "text-white"
                }`}
                style={{ left: 0, width: ENTRY_WIDTH - 20, top: y - 3, transform: "translateY(-100%)" }}
              >
                {entry.athlete.name}
              </p>
              <p
                className="absolute break-words text-[0.7rem] leading-4 text-zinc-500"
                style={{ left: 0, width: ENTRY_WIDTH - 20, top: y + 3 }}
              >
                {entry.athlete.gym}
              </p>
            </div>
          );
        })}

        {layout.matches.map((item) => {
          const winner = winnerOf(item.id);
          const isFinal = item.column === layout.columns;
          const left = columnLeft(item.column) + JUNCTION_OFFSET + 6;
          const boxWidth = COLUMN_WIDTH - JUNCTION_OFFSET - 18;
          const y = yOf(item.y);
          return (
            <div key={item.id}>
              <p
                className={`absolute break-words text-xs leading-4 ${
                  winner
                    ? isFinal
                      ? "font-black text-alma-gold"
                      : "font-bold text-white"
                    : "text-zinc-600"
                }`}
                style={{ left, width: boxWidth, top: y - 3, transform: "translateY(-100%)" }}
              >
                {winner ? winner.name : "—"}
                {winner ? <span className="sr-only">（{item.label}の勝者）</span> : null}
              </p>
              <p
                className="absolute whitespace-nowrap text-[0.65rem] leading-4 text-zinc-600"
                style={{ left, top: y + 3 }}
              >
                {item.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
