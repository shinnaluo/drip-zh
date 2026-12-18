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

// 数一行里没转义的双引号：奇数说明这一行结束时还停在引号里。
// 备注可以有换行，导出时整格会被一对引号包起来，里面的一行也可能
// 恰好以 #settings 开头 —— 那种行必须原样留着。
const endsInsideQuotes = (text) => {
  let count = 0
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] !== '"') continue
    // "" 是单元格里的转义引号，不算开合
    if (text[i + 1] === '"') {
      i += 1
      continue
    }
    count += 1
  }
  return count % 2 === 1
}

// 返回摘掉设置行后的 CSV 与解析出来的设置快照（老文件没有这行，settings 为 null）
export function splitSettingsLine(csv) {
  const lines = String(csv).split(/\r?\n/)
  let settings = null

  // 只认「文件末尾那一条、且不在引号里」的设置行。
  // 以前按行到处找，备注里写了以 #settings 开头的一行就会被当成设置行删掉。
  let last = lines.length - 1
  while (last >= 0 && lines[last].trim() === '') last -= 1

  const isWalkerLine =
    last >= 0 &&
    lines[last].startsWith(SETTINGS_LINE_PREFIX) &&
    !endsInsideQuotes(lines.slice(0, last).join('\n'))

  if (isWalkerLine) {
    const line = lines[last]
    lines.splice(last, 1)
    try {
      const parsed = JSON.parse(line.slice(SETTINGS_LINE_PREFIX.length))
      const isKnownVersion = parsed && parsed.version === SETTINGS_VERSION
      settings = isKnownVersion && parsed.settings ? parsed.settings : null
    } catch {
      // 这行坏了就只丢设置，数据照常导入
      settings = null
    }
  }

  return { csv: lines.join('\n'), settings }
}
