import objectPath from 'object-path'
import getColumnNamesForCsv from './get-csv-column-names'
import { hasRecordedSymptom } from '../empty-cycle-day'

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
    // 记录被删干净的旧数据会剩下一行只有日期的空行，导出时跳过：
    // 导出的文件是给人看和给别人导的，一整行只有日期没有任何意义
    .filter(hasRecordedSymptom)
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

  // 要不要加引号必须在转义之前判断：原来先.replace(/"/g, '""') 再检查特殊字符，
  // 而检查列表里没有双引号，于是备注里带英文引号（他说"好"）会导出成
  // 不加引号的 a""b，重新导入后引号内容直接错位。
  // \r 同理没被覆盖，Windows 换行会把一行拆成两行。
  const hasSpecialChars = /[",;\t\n\r.']/.test(val)

  if (!hasSpecialChars) return val

  return `"${val.replace(/"/g, '""')}"`
}
