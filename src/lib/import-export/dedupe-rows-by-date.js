// 同一份 CSV 里同一个日期出现多行并不罕见：两次导出的文件拼在一起、
// 在 Excel 里复制粘贴出一行、或者手工补记时忘了先删旧行。
// 「替换现有并导入」走的是「清库 + 逐行 create」，第二行同日期会撞主键，
// 用户只会看到一句英文的 Realm 报错（Line 3(2026-01-05): Attempting to
// create an object ... with an existing primary key value），整次导入作废。
// 这里先按日期合并：保留第一次出现的行位置，后面的行把「有值的字段」盖上去，
// 空着的字段不会把已有值抹掉——同一天两行本来就是互补的。
const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

// 浅拷贝不够：行里的症状是嵌套对象，浅拷贝后合并会改到调用方的原对象
function clonePlain(value) {
  if (Array.isArray(value)) return value.map(clonePlain)
  if (!isPlainObject(value)) return value
  return Object.keys(value).reduce((acc, key) => {
    acc[key] = clonePlain(value[key])
    return acc
  }, {})
}

function mergeInto(target, source) {
  Object.keys(source).forEach((key) => {
    const value = source[key]
    if (value === null || value === undefined) return
    const current = target[key]
    if (isPlainObject(value) && isPlainObject(current)) {
      mergeInto(current, value)
      return
    }
    target[key] = value
  })
}

// 返回按日期去重后的行；重复的日期合并到第一次出现的那一行上。
// 输入不会被就地修改（调用方还要拿原始行做预览/日志）。
export default function dedupeRowsByDate(rows) {
  const byDate = new Map()
  const deduped = []

  rows.forEach((row) => {
    const key = row && row.date
    if (!key) {
      deduped.push(row)
      return
    }
    const kept = byDate.get(key)
    if (!kept) {
      const copy = clonePlain(row)
      byDate.set(key, copy)
      deduped.push(copy)
      return
    }
    mergeInto(kept, row)
  })

  return deduped
}
