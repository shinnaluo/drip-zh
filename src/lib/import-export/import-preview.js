// 导入前的影响面统计：文件里有多少天、其中多少天是新增、多少天会覆盖现有记录。
// 只做纯计算，不读库 —— 日期由调用方传入。
export function buildImportPreview(dates, existingDates) {
  const unique = [...new Set(dates)].sort()
  const existing = new Set(existingDates)
  const added = unique.filter((date) => !existing.has(date)).length

  return {
    total: unique.length,
    added,
    replaced: unique.length - added,
    first: unique[0] || '',
    last: unique[unique.length - 1] || '',
  }
}
