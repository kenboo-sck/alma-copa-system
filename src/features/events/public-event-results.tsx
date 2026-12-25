import Link from "next/link";
import type { ReactNode } from "react";

import { PublicEventBracket } from "./public-event-bracket";

import { layoutBracket } from "@/lib/event-results/bracket-layout";
import { resolveTournament } from "@/lib/event-results/resolve-tournament";
import type {
  BracketSlot,
  EventResults,
  IndividualCategory,
  Place,
  PodiumEntry,
  ResultAthlete,
  TeamCategory,
  TeamEntry,
  TournamentMatch,
} from "@/lib/event-results/types";

type PublicEventResultsViewProps = {
  results: EventResults;
};

const PLACE_LABELS: Record<Place, string> = {
  1: "優勝",
  2: "準優勝",
  3: "3位",
};

const DIVISION_LABELS: Record<IndividualCategory["division"], string> = {
  gi: "Gi",
  nogi: "No-Gi",
};

const FORMAT_LABELS: Record<IndividualCategory["bracket"]["format"], string> = {
  tournament: "トーナメント",
  league: "総当たりリーグ戦",
  single: "試合なし",
  missing: "組み合わせ表なし",
};

const TEAMS_SECTION_ID = "group-teams";

function countAthletes(category: IndividualCategory) {
  const names = new Set(category.podium.map((entry) => entry.athlete.name));
  const { bracket } = category;
  if (bracket.format === "tournament") {
    for (const match of bracket.matches) {
      for (const slot of match.slots) {
        if ("athlete" in slot) {
          names.add(slot.athlete.name);
        }
      }
    }
  } else if (bracket.format === "league") {
    for (const match of bracket.matches) {
      for (const athlete of match.athletes) {
        names.add(athlete.name);
      }
    }
  }
  return names.size;
}

function AthleteName({
  athlete,
  state = "plain",
}: {
  athlete: ResultAthlete;
  state?: "plain" | "winner" | "loser";
}) {
  return (
    <span className="flex min-w-0 items-start gap-2">
      <span
        aria-hidden="true"
        className={`mt-[0.45rem] h-2 w-2 shrink-0 rounded-full ${
          state === "winner" ? "bg-alma-gold" : "bg-transparent"
        }`}
      />
      <span className="min-w-0">
        <span
          className={`block break-words text-[0.95rem] leading-6 ${
            state === "winner"
              ? "font-black text-white"
              : state === "loser"
                ? "font-semibold text-zinc-500"
                : "font-semibold text-white"
          }`}
        >
          {athlete.name}
          {state === "winner" ? <span className="sr-only">（勝ち）</span> : null}
        </span>
        <span className="block break-words text-xs leading-5 text-zinc-500">
          {athlete.gym}
        </span>
      </span>
    </span>
  );
}

function Podium({ podium }: { podium: PodiumEntry[] }) {
  return (
    <dl className="divide-y divide-white/[0.06]">
      {podium.map((entry, index) => (
        <div
          key={`${entry.place}-${index}`}
          className={`grid grid-cols-[4rem_minmax(0,1fr)] gap-x-3 px-4 py-2.5 sm:px-5 ${
            entry.place === 1 ? "bg-alma-gold/[0.07]" : ""
          }`}
        >
          <dt
            className={`pt-0.5 text-sm font-bold ${
              entry.place === 1 ? "text-alma-gold" : "text-zinc-400"
            }`}
          >
            {PLACE_LABELS[entry.place]}
          </dt>
          <dd className="min-w-0">
            <span className="block break-words text-[0.95rem] font-bold leading-6 text-white">
              {entry.athlete.name}
            </span>
            <span className="block break-words text-xs leading-5 text-zinc-400">
              {entry.athlete.gym}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function MatchRow({
  label,
  sides,
  hasResult,
}: {
  label: string;
  sides: [ReactNode, ReactNode];
  hasResult: boolean;
}) {
  return (
    <li className="px-4 py-3 sm:px-5">
      <p className="text-xs font-semibold tabular-nums text-zinc-500">{label}</p>
      <div className="mt-1.5 grid gap-1.5 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-start sm:gap-3">
        {sides[0]}
        <span className="pl-4 text-[0.7rem] font-black tracking-[0.2em] text-zinc-600 sm:pl-0 sm:pt-1">
          VS
        </span>
        {sides[1]}
      </div>
      {hasResult ? null : <p className="mt-1.5 text-right text-[0.7rem] text-zinc-600">勝敗記録なし</p>}
    </li>
  );
}

function TournamentMatches({ category, matches }: { category: IndividualCategory; matches: TournamentMatch[] }) {
  const resolved = resolveTournament(matches, category.podium);
  // 組み合わせ表と大会結果が食い違うカテゴリーは、勝者を推測せずに対戦カードだけを載せる。
  const showWinners = !category.note && resolved.problems.length === 0;
  const winnerOf = (matchId: string) => (showWinners ? resolved.winners[matchId] ?? null : null);
  const labelById = new Map(matches.map((match) => [match.id, match.label]));

  const rounds =
    resolved.rounds.length > 0
      ? resolved.rounds
      : [{ label: "試合", matchIds: matches.map((match) => match.id) }];
  const matchById = new Map(matches.map((match) => [match.id, match]));

  function slotContent(slot: BracketSlot, winner: ResultAthlete | null) {
    const athlete = "athlete" in slot ? slot.athlete : winnerOf(slot.fromMatch);
    if (!athlete) {
      const fromLabel = "fromMatch" in slot ? labelById.get(slot.fromMatch) : undefined;
      return (
        <span className="pl-4 text-sm leading-6 text-zinc-500">
          （{fromLabel ?? "前の試合"}の勝者）
        </span>
      );
    }
    const state = winner ? (winner.name === athlete.name ? "winner" : "loser") : "plain";
    return <AthleteName athlete={athlete} state={state} />;
  }

  const layout = layoutBracket(matches);

  return (
    <div>
      {/* PC・タブレットはトーナメント表、スマートフォンは回戦ごとの一覧。 */}
      {layout ? (
        <div className="hidden md:block">
          <PublicEventBracket layout={layout} matches={matches} winnerOf={winnerOf} />
        </div>
      ) : null}
      <div className={layout ? "md:hidden" : undefined}>
        {rounds.map((round) => (
          <section key={round.label}>
            <h5 className="border-y border-white/[0.06] bg-white/[0.02] px-4 py-1.5 text-xs font-bold tracking-[0.12em] text-alma-gold/90 sm:px-5">
              {round.label}
            </h5>
            <ol className="divide-y divide-white/[0.06]">
              {round.matchIds.map((matchId) => {
                const match = matchById.get(matchId);
                if (!match) {
                  return null;
                }
                const winner = winnerOf(match.id);
                return (
                  <MatchRow
                    key={match.id}
                    label={match.label}
                    hasResult={winner !== null}
                    sides={[slotContent(match.slots[0], winner), slotContent(match.slots[1], winner)]}
                  />
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

function CategoryMatches({ category }: { category: IndividualCategory }) {
  const { bracket } = category;

  if (bracket.format === "tournament") {
    return <TournamentMatches category={category} matches={bracket.matches} />;
  }

  if (bracket.format === "league") {
    return (
      <div>
        <ol className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
          {bracket.matches.map((match) => (
            <MatchRow
              key={match.id}
              label={match.label}
              hasResult
              sides={[
                <AthleteName key="0" athlete={match.athletes[0]} />,
                <AthleteName key="1" athlete={match.athletes[1]} />,
              ]}
            />
          ))}
        </ol>
        <p className="border-t border-white/[0.06] px-4 py-2.5 text-xs text-zinc-500 sm:px-5">
          総当たりのため、各試合の勝敗は載せていません。順位は上の入賞者をご覧ください。
        </p>
      </div>
    );
  }

  if (bracket.format === "missing") {
    return (
      <p className="border-t border-white/[0.06] px-4 py-3 text-sm text-zinc-500 sm:px-5">
        組み合わせ表の掲載はありません。
      </p>
    );
  }

  return null;
}

function CategoryCard({ category }: { category: IndividualCategory }) {
  return (
    <article className="overflow-hidden rounded-xl border border-white/10 bg-[linear-gradient(145deg,rgba(255,255,255,0.05),rgba(255,255,255,0.015))]">
      <header className="flex items-start justify-between gap-3 border-b border-alma-gold/20 bg-alma-gold/[0.06] px-4 py-3 sm:px-5">
        <h4 className="min-w-0 break-words text-[0.95rem] font-bold leading-6 text-white sm:text-base">
          <span className="mr-2 inline-flex rounded-sm bg-alma-gold px-1.5 py-0.5 align-[0.1em] text-[0.65rem] font-black uppercase tracking-[0.12em] text-black">
            {DIVISION_LABELS[category.division]}
          </span>
          {category.title}
        </h4>
        <span className="shrink-0 pt-0.5 text-right text-xs font-semibold leading-5 text-zinc-400">
          {/* 入賞者のみのカテゴリーは、組み合わせ表の人数が当日と合わない場合があるため人数も出さない。 */}
          {category.podiumOnly ? (
            "入賞者のみ"
          ) : (
            <>
              {countAthletes(category)}名
              <span className="block text-[0.7rem] font-medium text-zinc-500">
                {FORMAT_LABELS[category.bracket.format]}
              </span>
            </>
          )}
        </span>
      </header>
      <Podium podium={category.podium} />
      {category.note ? (
        <p className="border-t border-white/[0.06] bg-white/[0.02] px-4 py-2.5 text-xs leading-5 text-zinc-400 sm:px-5">
          ※{category.note}
        </p>
      ) : null}
      {category.podiumOnly ? null : <CategoryMatches category={category} />}
    </article>
  );
}

function TeamSide({ team, state }: { team: TeamEntry; state: "winner" | "loser" | "plain" }) {
  return (
    <div className="min-w-0">
      <p
        className={`flex items-start gap-2 break-words text-[0.95rem] leading-6 ${
          state === "winner"
            ? "font-black text-white"
            : state === "loser"
              ? "font-semibold text-zinc-500"
              : "font-semibold text-white"
        }`}
      >
        <span
          aria-hidden="true"
          className={`mt-[0.45rem] h-2 w-2 shrink-0 rounded-full ${
            state === "winner" ? "bg-alma-gold" : "bg-transparent"
          }`}
        />
        <span className="min-w-0">
          {team.name}
          {state === "winner" ? <span className="sr-only">（勝ち）</span> : null}
        </span>
      </p>
      <ul className="mt-1 space-y-0.5 pl-4 text-xs leading-5 text-zinc-400">
        {team.members.map((member, index) => (
          <li key={`${index}-${member}`} className="break-words">
            {member}
          </li>
        ))}
      </ul>
    </div>
  );
}

function TeamCard({ category }: { category: TeamCategory }) {
  return (
    <article className="overflow-hidden rounded-xl border border-white/10 bg-[linear-gradient(145deg,rgba(255,255,255,0.05),rgba(255,255,255,0.015))]">
      <header className="flex items-start justify-between gap-3 border-b border-alma-gold/20 bg-alma-gold/[0.06] px-4 py-3 sm:px-5">
        <h4 className="min-w-0 break-words text-[0.95rem] font-bold leading-6 text-white sm:text-base">
          {category.title}
        </h4>
        <span className="shrink-0 pt-0.5 text-xs font-semibold text-zinc-400">
          {category.matches.length}試合
        </span>
      </header>
      <dl className="divide-y divide-white/[0.06]">
        {category.podium.map((entry) => (
          <div
            key={entry.place}
            className={`grid grid-cols-[4rem_minmax(0,1fr)] gap-x-3 px-4 py-2.5 sm:px-5 ${
              entry.place === 1 ? "bg-alma-gold/[0.07]" : ""
            }`}
          >
            <dt
              className={`text-sm font-bold ${
                entry.place === 1 ? "text-alma-gold" : "text-zinc-400"
              }`}
            >
              {PLACE_LABELS[entry.place]}
            </dt>
            <dd className="min-w-0 break-words text-[0.95rem] font-bold text-white">
              {entry.team}
            </dd>
          </div>
        ))}
      </dl>
      <ol className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
        {category.matches.map((match) => (
          <li key={match.id} className="px-4 py-3 sm:px-5">
            <p className="text-xs font-semibold text-zinc-500">{match.label}</p>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-3">
              <TeamSide
                team={match.teams[0]}
                state={match.winner === null ? "plain" : match.winner === 0 ? "winner" : "loser"}
              />
              <span className="pl-4 text-[0.7rem] font-black tracking-[0.2em] text-zinc-600 sm:pl-0 sm:pt-1">
                VS
              </span>
              <TeamSide
                team={match.teams[1]}
                state={match.winner === null ? "plain" : match.winner === 1 ? "winner" : "loser"}
              />
            </div>
          </li>
        ))}
      </ol>
      {category.note ? (
        <p className="border-t border-white/[0.06] px-4 py-2.5 text-xs leading-5 text-zinc-500 sm:px-5">
          {category.note}
        </p>
      ) : null}
    </article>
  );
}

function SectionHeading({ children, count }: { children: ReactNode; count: number }) {
  return (
    <h3 className="flex items-baseline justify-between gap-3 border-b border-alma-gold/30 pb-2">
      <span className="text-lg font-black text-alma-gold sm:text-xl">{children}</span>
      <span className="shrink-0 text-xs font-semibold text-zinc-400">{count}カテゴリー</span>
    </h3>
  );
}

export function PublicEventResultsView({ results }: PublicEventResultsViewProps) {
  const groups = results.groups
    .map((group) => ({
      ...group,
      categories: results.individual.filter((category) => category.group === group.id),
    }))
    .filter((group) => group.categories.length > 0);

  return (
    <div className="bg-[#050505] text-white">
      <section className="relative overflow-hidden border-b border-white/10 bg-[radial-gradient(circle_at_50%_0%,rgba(214,173,69,0.1),transparent_34%),linear-gradient(180deg,#060712_0%,#050505_100%)]">
        <div className="relative mx-auto w-full max-w-[1000px] px-4 pb-10 pt-12 text-center sm:px-6 sm:pb-12 sm:pt-16 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.34em] text-alma-gold/90">
            Results
          </p>
          <h1 className="mt-4 break-words text-3xl font-black leading-tight text-white sm:text-5xl">
            {results.eventTitle}
          </h1>
          <p className="mt-4 text-base font-bold text-zinc-200 sm:text-lg">対戦表・結果</p>
          <div className="mx-auto mt-6 h-1 w-16 bg-alma-gold" />
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={`/events/${results.eventId}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-alma-gold transition hover:text-[#e0be58]"
          >
            <span aria-hidden="true">←</span>
            大会詳細へ戻る
          </Link>
          <p className="text-sm text-zinc-400">
            個人戦 {results.individual.length}カテゴリー / 団体戦 {results.teams.length}カテゴリー
          </p>
        </div>

        <nav aria-label="区分" className="mt-6 flex flex-wrap gap-2 border-y border-white/10 py-4">
          {groups.map((group) => (
            <a
              key={group.id}
              href={`#group-${group.id}`}
              className="inline-flex min-h-10 items-center rounded-md border border-alma-gold/40 px-4 text-sm font-bold text-alma-gold transition hover:bg-alma-gold/10"
            >
              {group.label}
              <span className="ml-2 text-xs font-semibold text-zinc-400">
                {group.categories.length}
              </span>
            </a>
          ))}
          {results.teams.length > 0 ? (
            <a
              href={`#${TEAMS_SECTION_ID}`}
              className="inline-flex min-h-10 items-center rounded-md border border-alma-gold/40 px-4 text-sm font-bold text-alma-gold transition hover:bg-alma-gold/10"
            >
              団体戦
              <span className="ml-2 text-xs font-semibold text-zinc-400">{results.teams.length}</span>
            </a>
          ) : null}
        </nav>

        <div className="mt-8 space-y-12">
          <section>
            <h2 className="flex items-center gap-3 text-2xl font-black text-white sm:text-3xl">
              <span className="h-6 w-1 bg-alma-gold" aria-hidden="true" />
              個人戦
            </h2>
            <div className="mt-6 space-y-10">
              {groups.map((group) => (
                <section key={group.id} id={`group-${group.id}`} className="scroll-mt-24">
                  <SectionHeading count={group.categories.length}>{group.label}</SectionHeading>
                  <div className="mt-4 space-y-4">
                    {group.categories.map((category) => (
                      <CategoryCard key={category.id} category={category} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </section>

          {results.teams.length > 0 ? (
            <section id={TEAMS_SECTION_ID} className="scroll-mt-24">
              <h2 className="flex items-center gap-3 text-2xl font-black text-white sm:text-3xl">
                <span className="h-6 w-1 bg-alma-gold" aria-hidden="true" />
                団体戦
              </h2>
              <div className="mt-6 space-y-4">
                {results.teams.map((category) => (
                  <TeamCard key={category.id} category={category} />
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <div className="mt-10 space-y-1 text-xs leading-6 text-zinc-500">
          <p>● は試合の勝者です。</p>
          {results.footnote ? <p>{results.footnote}</p> : null}
        </div>
      </section>
    </div>
  );
}
