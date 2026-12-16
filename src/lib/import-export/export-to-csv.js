import objectPath from 'object-path'
import getColumnNamesForCsv from './get-csv-column-names'

// 只有这些列存的是「固定英文枚举」（黏液 high/low、宫颈 firm/soft 等），
// 导出时统一小写，手工改过大小写也还能被导入识别。
// 备注是用户自己写的自由文本，绝不能改写大小写 —— 以前全局 toLowerCase，
// 导出一遍备注里的大写就永久没了。
const ENUM_COLUMN_PREFIXES = [
  'bleeding',
  'mucus',
  'cervix',
  'sex',
  'desire',
  'pain',
  'mood',
  'disturbance',
]

const isEnumColumn = (column) =>
  ENUM_COLUMN_PREFIXES.some(
    (prefix) => column === prefix || column.startsWith(`${prefix}.`)
  )

export default function transformToCsv(cycleDays) {
  const columnNames = getColumnNamesForCsv()
  const rows = cycleDays
    .map((day) => {
      return columnNames.map((column) => {
        const val = objectPath.get(day, column)
        return typeof val === 'string' ? csvify(val, column) : val
      })
    })
    .map((row) => row.join(','))
  rows.unshift(columnNames.join(','))
  return rows.join('\n')
}

function csvify(val, column) {
  if (isEnumColumn(column)) val = val.toLowerCase()

  // we wrap fields with special characters in quotes,
  // thus have to escape actual quotes
  val = val.replace(/"/g, '""')

  const hasSpecialChars =
    val.includes('\n') ||
    val.includes('\t') ||
    val.includes(',') ||
    val.includes(';') ||
    val.includes('.') ||
    val.includes("'")

  return hasSpecialChars ? `"${val}"` : val
}
