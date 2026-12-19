import { splitSettingsLine } from './settings-line'

// 导出的单文件会把设置快照附在末尾，导入时又会被回填到当前设置上。
// 但这句话以前只在导入成功后才出现（「另外恢复了 N 项设置」）：
// 用户在弹窗里读到的只有「保留现有数据吗？」，于是以为「保留现有并导入」
// 连设置一起保留，点完之后模式、记录项目、提醒、外观全被换成文件里的旧一套。
// 这个判断放在这里，好让弹窗在用户做选择之前就能说出来。
export function fileCarriesSettings(fileContent) {
  try {
    return Boolean(splitSettingsLine(fileContent).settings)
  } catch {
    return false
  }
}

// 弹窗正文按「说明 / 影响面 / 额外提醒」分段拼，空段直接跳过，
// 免得出现连续两个空行或者末尾多一段空白
export function buildImportMessage(parts) {
  return parts.filter(Boolean).join('\n\n')
}
