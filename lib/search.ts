/** 入力された文字をそのまま探す ilike パターン（% や _ をワイルドカードにしない） */
export function containsPattern(text: string): string {
  return `%${text.trim().replace(/[\\%_]/g, '\\$&')}%`
}

/**
 * 複数の列のどれかに text を含む、という .or() の条件を作る。
 * 値を引用符で囲まないと、カンマや括弧を含む検索語で構文エラーになる。
 */
export function containsInAny(columns: string[], text: string): string {
  const quoted = `"${containsPattern(text).replace(/[\\"]/g, '\\$&')}"`
  return columns.map((column) => `${column}.ilike.${quoted}`).join(',')
}
