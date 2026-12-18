// 空文件保护：只有表头、一行数据都没有的 CSV 解析出来是 []。
// 以前这里放行，用户选「删除并导入」就会先把整库删掉、再导入零条，
// 弹窗还显示「导入成功」——数据直接清空。宁可报错，也不能静默清库。
export function assertHasRows(cycleDays) {
  if (!Array.isArray(cycleDays) || cycleDays.length === 0) {
    throw new Error('EMPTY_IMPORT_FILE')
  }
  return cycleDays
}

export default assertHasRows
