// 「保留现有并导入」时，文件里**整列都没带**的项要保留库里的原值。
// 以前一律「用这一行的内容整条替换」，于是拿一份老版本导出（或手工删掉几列）
// 的 CSV 导入，那几列虽然文件里根本没提，也会在文件覆盖到的每一天上被清空：
// 「保留现有」把用户没打算改的数据一起抹了，而且没有任何提示。
// 单元格是空的仍然按空处理——那是文件明确说了「这天没有这一项」。
const getByPath = (obj, path) =>
  path.reduce(
    (acc, key) => (acc === null || acc === undefined ? acc : acc[key]),
    obj
  )

const setByPath = (obj, path, value) => {
  let cursor = obj
  path.slice(0, -1).forEach((key) => {
    if (cursor[key] === null || cursor[key] === undefined) cursor[key] = {}
    cursor = cursor[key]
  })
  cursor[path[path.length - 1]] = value
}

/**
 * @param {object} options
 * @param {object} options.row 解析出来的一行（CSV 里这一天）
 * @param {object|null|undefined} options.existing 库里这一天的记录（已转成普通对象）
 * @param {Set<string>|string[]} options.presentColumns 文件表头里出现的列
 * @param {string[]} options.allColumns 全部列
 * @returns {object} 合并后的一行（不修改入参）
 */
export function mergeMissingColumns({
  row,
  existing,
  presentColumns,
  allColumns = [],
}) {
  if (!existing) return row

  const present =
    presentColumns instanceof Set
      ? presentColumns
      : new Set(presentColumns || [])
  const merged = { ...row }

  allColumns.forEach((column) => {
    if (present.has(column)) return
    const path = column.split('.')
    const value = getByPath(existing, path)
    // 库里本来就是空的，没有可保留的东西
    if (value === null || value === undefined) return
    setByPath(merged, path, value)
  })

  return merged
}

export default mergeMissingColumns
