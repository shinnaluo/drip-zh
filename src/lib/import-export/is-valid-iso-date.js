import { LocalDate } from '@js-joda/core'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

// 只查 YYYY-MM-DD 的形状还不够：2026-13-01、2026-02-30、0000-00-00 都符合这个正则。
// 这类日期一旦写进库，首页 / 日历 / 统计每次显示都要 format-date 里的
// LocalDate.parse，会直接抛异常（红屏），而导入时却报「成功」。
export const isWellFormedIsoDate = (value) =>
  typeof value === 'string' && DATE_PATTERN.test(value)

export const isValidIsoDate = (value) => {
  if (!isWellFormedIsoDate(value)) return false
  try {
    LocalDate.parse(value)
    return true
  } catch {
    return false
  }
}
