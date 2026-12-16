// 导出文件只有一份：Android 的「保存到」面板一次只能落一个文件，
// 所以设置快照没法作为第二个文件一起给。这里把它作为文件末尾的一行
// `#settings {...}` 附在 CSV 后面，导入时先摘掉这行再解析，
// 这样换机只带一个文件也能把模式、提醒、外观一起搬过去。
export const SETTINGS_LINE_PREFIX = '#settings '
// 格式随版本演进：以后改了结构就把版本加一，
// 旧版 App 遇到不认识的版本宁可丢设置，也不能按老结构瞎套
const SETTINGS_VERSION = 1

export function appendSettingsLine(csv, settings) {
  if (!settings) return csv
  const payload = JSON.stringify({ version: SETTINGS_VERSION, settings })
  const trimmed = String(csv).replace(/\s+$/, '')
  return `${trimmed}\n${SETTINGS_LINE_PREFIX}${payload}\n`
}

// 返回摘掉设置行后的 CSV 与解析出来的设置快照（老文件没有这行，settings 为 null）
export function splitSettingsLine(csv) {
  const lines = String(csv).split(/\r?\n/)
  const kept = []
  let settings = null

  lines.forEach((line) => {
    if (!line.startsWith(SETTINGS_LINE_PREFIX)) {
      kept.push(line)
      return
    }
    try {
      const parsed = JSON.parse(line.slice(SETTINGS_LINE_PREFIX.length))
      const isKnownVersion = parsed && parsed.version === SETTINGS_VERSION
      settings = isKnownVersion && parsed.settings ? parsed.settings : null
    } catch {
      // 这行坏了就只丢设置，数据照常导入
      settings = null
    }
  })

  return { csv: kept.join('\n'), settings }
}
