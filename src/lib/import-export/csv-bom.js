export const UTF8_BOM = '\ufeff'

// Excel / WPS 打开没有 BOM 的 UTF-8 CSV 时按系统 ANSI（简体中文 Windows 是 GBK）解码，
// 备注里的中文全变乱码。导出的主要用途就是拿去表格里分析，所以落盘前补一个 BOM。
// 回头再导入不受影响：导入侧本来就会剥掉首行的 BOM，csvtojson 也会吃。
//
// @param {string} text
// @returns {string}
export function withUtf8Bom(text) {
  if (typeof text !== 'string') return ''
  return text.startsWith(UTF8_BOM) ? text : `${UTF8_BOM}${text}`
}
