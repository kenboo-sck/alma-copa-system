// 管理画面で選手の生年月日を表示するための整形（例: 「1990年4月15日」）。
// 保存済みの値だけを使い、年齢・氏名などから推測しない。
//
// 保存形式:
// - 新形式: 申込時の "YYYY-MM-DD" を new Date() で変換した値（UTC の 0 時）。
//   サーバーの既存処理と同じく UTC の年月日として読む（閲覧環境の時差で 1 日ずれないように）。
// - 旧形式の代表者申込: "YYYY-MM-DD" の文字列のまま。
// 上記以外（時刻が 0 時でない日時・形式の違う文字列・存在しない日付など）は「確認が必要」とする。

export const BIRTH_DATE_MISSING_LABEL = "未登録";
export const BIRTH_DATE_INVALID_LABEL = "確認が必要";

function formatParts(year: number, month: number, day: number) {
  return `${year}年${month}月${day}日`;
}

function isValidCalendarDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function toStoredDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return value;
  }

  // Firestore の Timestamp（クライアント・サーバーどちらの SDK でも toDate を持つ）。
  if (
    value &&
    typeof value === "object" &&
    typeof (value as { toDate?: unknown }).toDate === "function"
  ) {
    const converted = (value as { toDate: () => unknown }).toDate();
    return converted instanceof Date ? converted : null;
  }

  return null;
}

export function formatBirthDateLabel(value: unknown): string {
  if (value === null || value === undefined) {
    return BIRTH_DATE_MISSING_LABEL;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return BIRTH_DATE_MISSING_LABEL;
    }

    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (!match) {
      return BIRTH_DATE_INVALID_LABEL;
    }

    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    return isValidCalendarDate(year, month, day)
      ? formatParts(year, month, day)
      : BIRTH_DATE_INVALID_LABEL;
  }

  const date = toStoredDate(value);
  if (!date || Number.isNaN(date.getTime())) {
    return BIRTH_DATE_INVALID_LABEL;
  }

  const isUtcMidnight =
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0;

  if (!isUtcMidnight) {
    return BIRTH_DATE_INVALID_LABEL;
  }

  return formatParts(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}
