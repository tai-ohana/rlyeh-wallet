/**
 * 日付の計算は日本時間にそろえる。
 * サーバー（UTC）と閲覧者の端末で結果が変わると、画面の表示が食い違うため。
 * 日本には夏時間がないので、9時間ずらすだけでよい。
 */
const JST_OFFSET_MS = 9 * 60 * 60 * 1000

export function jstParts(value: string | number | Date = Date.now()) {
  const d = new Date(new Date(value).getTime() + JST_OFFSET_MS)
  return {
    year: d.getUTCFullYear(),
    /** 1〜12 */
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
  }
}

/** 日本時間の年月日0時を指す Date。day は0や負の数でもよい（前の月に繰り下がる） */
export function jstMidnight(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day) - JST_OFFSET_MS)
}

/** 2026/1/5 */
export function formatShortDate(value: string): string {
  const { year, month, day } = jstParts(value)
  return `${year}/${month}/${day}`
}
