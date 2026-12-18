// 体温输入框的内容 → 数字。空串、只有空格、只剩小数点、非数字一律返回 null：
// 以前直接 Number(value)，用户把输入框清空时得到的是 0，
// 于是「删掉今天的体温」实际写进了 0 ℃，图表被拉到 0、3 over 6 判定也失真。
// 单独放在这里（不 import 数据库）是为了能直接单测。
export const parseTemperatureInput = (value: unknown): number | null => {
  if (value === null || value === undefined) return null
  const trimmed = String(value).replace(',', '.').trim()
  if (!trimmed || trimmed === '.') return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

export default parseTemperatureInput
