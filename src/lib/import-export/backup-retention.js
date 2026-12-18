// 备份文件的排序与裁剪规则，单独放这里是为了能直接单测。
// 排序错一次就会把最新那份当成旧的删掉，是再也不会回来的数据损失：
// 老设备上 readDir 可能给不出 mtime，那时必须退回文件名里的时间戳，
// 不能让「没有时间」的文件随便排到队尾被裁掉。
const STAMP_PATTERN = /backup-(\d{8}T\d{4}(?:\d{2})?)/

// drip-data-backup-20261208T093015.csv → 20261208T093015
export function stampOf(name = '') {
  const match = String(name).match(STAMP_PATTERN)
  return match ? match[1] : ''
}

const mtimeOf = (file) => {
  const value = file && file.mtime
  if (!value) return 0
  if (value instanceof Date) return value.getTime()
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

// 从新到旧
export function sortBackupsDesc(files = []) {
  return [...files].sort((a, b) => {
    const byMtime = mtimeOf(b) - mtimeOf(a)
    if (byMtime) return byMtime
    return stampOf(b.name).localeCompare(stampOf(a.name))
  })
}

// 超出上限的部分（返回需要删掉的文件，从旧到新排列）
export function selectBackupsToPrune(files = [], limit) {
  const keep = Number(limit)
  // 上限读不出来时宁可不删：以前一旦拿到 0/NaN，slice(0) 会把所有备份删光
  if (!Number.isFinite(keep) || keep <= 0) return []
  return sortBackupsDesc(files).slice(keep).reverse()
}
