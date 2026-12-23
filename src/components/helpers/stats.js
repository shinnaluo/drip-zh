// 「N 天」这种计数在数据不成立时的兜底。
// 距上次经期超过 99 天（maxCycleLength）时，getStats()[0].cycleLength 是 null，
// 以前直接把 null 塞进 t('shared.day', { count: null })，弹窗那一格会印出
// 「null 天」或者只剩一个「天」，和同一行标注的「进行中」一起看像数据丢了。
export const DASH = '—'

export function dayCountText(count, t) {
  if (typeof count !== 'number' || !(count > 0)) return DASH
  return t('shared.day', { count })
}
