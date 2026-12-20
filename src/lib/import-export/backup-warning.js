// 导入、恢复、清空三条路都会先自动备份一次，界面（「设置 → 数据」顶部说明、
// 清空确认框）也明确承诺了「先在本机留一份」。备份失败以前只写进 console，
// 用户照样收到「已导入 / 已恢复」，直到真要反悔时才发现没有退路。
// 这里把失败提示统一拼到成功消息后面，至少让用户当场知道这次没有安全网。
export function appendBackupWarning(message, warning) {
  if (!warning) return message
  return `${message}\n\n${warning}`
}

// 一次操作可能同时有两种坏消息（没备份、设置没回填全）。
// 「导入数据」和「从备份恢复」两条路都要拼，拼法必须一致
export function withWarnings(message, warnings) {
  return warnings.filter(Boolean).reduce(appendBackupWarning, message)
}
