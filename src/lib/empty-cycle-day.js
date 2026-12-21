// 一天的记录被删干净后，数据库里剩下的那一行只有 date 和一个 false 的
// isCycleStart：日历上看不见、也算不出任何东西，可它还会被当成「记录过的
// 一天」算进统计页的记录天数、被导出成一整行只有日期的空行、被备份说成
// 「共 N 条记录」多算一条。这里给「这天到底还有东西吗」一个统一口径，
// 写库时顺手清掉，读侧（统计/导出/备份）再兜一层旧数据。
export const RECORDED_FIELDS = [
  'temperature',
  'bleeding',
  'mucus',
  'cervix',
  'note',
  'desire',
  'sex',
  'pain',
  'mood',
  'lh',
  'disturbance',
]

// 这天还有没有至少一项记录。Realm 对象和普通 JS 对象都适用。
export function hasRecordedSymptom(day) {
  if (!day) return false
  return RECORDED_FIELDS.some((field) => day[field] != null)
}

// 可以整行删掉吗：一个记录都没有，而且不是周期起点。
// 起点是算周期长度/预测的锚点，哪怕当天记录被清空也得留着。
export function isDeletableEmptyDay(day) {
  if (!day) return false
  return !day.isCycleStart && !hasRecordedSymptom(day)
}
