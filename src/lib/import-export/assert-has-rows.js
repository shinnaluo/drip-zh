// 空文件保护：只有表头、一行数据都没有的 CSV 解析出来是 []。
// 以前这里放行，用户选「删除并导入」就会先把整库删掉、再导入零条，
// 弹窗还显示「导入成功」——数据直接清空。宁可报错，也不能静默清库。
//
// 但「只有表头 + 设置行」的文件是合法的（设置本身可以单独备份），
// 所以这里带上 code，让上层把「这份文件只有设置」和「文件坏了」分开处理，
// 而不是一律当错误弹给用户。
export const EMPTY_IMPORT_FILE = 'EMPTY_IMPORT_FILE'

export function assertHasRows(cycleDays) {
  if (!Array.isArray(cycleDays) || cycleDays.length === 0) {
    const error = new Error(EMPTY_IMPORT_FILE)
    error.code = EMPTY_IMPORT_FILE
    throw error
  }
  return cycleDays
}

export default assertHasRows
