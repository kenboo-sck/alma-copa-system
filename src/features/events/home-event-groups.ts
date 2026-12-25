// トップページの大会一覧を「受付中」「これから受付」「終了」に分ける。
// 受付状態の判定（getEntryState）は呼び出し側から渡す。

type EntryStateLike = { label: string; canEnter: boolean };

export type HomeEventGroups<T> = {
  accepting: T[];
  upcoming: T[];
  ended: T[];
};

export function groupEventsForHome<T extends { eventDate: Date | null }>(
  events: T[],
  getState: (event: T) => EntryStateLike,
): HomeEventGroups<T> {
  const groups: HomeEventGroups<T> = { accepting: [], upcoming: [], ended: [] };

  for (const event of events) {
    const state = getState(event);
    if (state.canEnter) {
      groups.accepting.push(event);
    } else if (state.label === "受付終了") {
      groups.ended.push(event);
    } else {
      groups.upcoming.push(event);
    }
  }

  // 終了した大会は、直近の大会が上に来るよう開催日の新しい順にする（日付なしは最後）。
  groups.ended.sort(
    (a, b) => (b.eventDate?.getTime() ?? -Infinity) - (a.eventDate?.getTime() ?? -Infinity),
  );

  return groups;
}
