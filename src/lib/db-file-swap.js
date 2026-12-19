// 换数据库密钥（设置/修改/删除应用密码）时用到的几个临时文件名。
// 换位过程的铁律：磁盘上任何一刻都必须留着一份能打开的库。
export const ENCRYPTION_COPY_FILE = 'copied.realm'
export const ENCRYPTION_BACKUP_FILE = 'encryption-switch.realm'

export function siblingPath(path, name) {
  const dir = String(path).split('/')
  dir.pop()
  dir.push(name)
  return dir.join('/')
}

export async function removeIfExists(fileSystem, path) {
  if (await fileSystem.exists(path)) await fileSystem.unlink(path)
}

// 把已经写好的新库（copyPath）挪到正式路径上，旧库先改名成 backupPath。
// 老写法是「删掉旧库 → 把新库挪过来」：删完还没挪的那一瞬间如果被系统杀掉，
// 正式路径上什么都没有，下次启动 Realm 直接在那儿新建一个空库，
// 用户看起来就是「所有记录凭空消失」（旧数据其实还在 copied.realm 里，
// 但没有任何代码会回去读它）。现在改成先改名再顶替，并且顶替失败就回滚。
export async function replaceFileWithBackup({
  targetPath,
  copyPath,
  backupPath,
  fileSystem,
}) {
  await removeIfExists(fileSystem, backupPath)
  await fileSystem.moveFile(targetPath, backupPath)

  try {
    await fileSystem.moveFile(copyPath, targetPath)
  } catch (error) {
    await fileSystem.moveFile(backupPath, targetPath)
    throw error
  }

  await removeIfExists(fileSystem, backupPath)
}

// 上一次换密钥中途被杀掉的话，正式路径是空的、备份还在。
// 启动时先把备份放回去，绝不能让 Realm 在空路径上新建一个空库。
// 返回 true 表示这次确实做了恢复。
export async function restoreBackupIfMissing({
  targetPath,
  backupPath,
  fileSystem,
}) {
  const hasTarget = await fileSystem.exists(targetPath)
  const hasBackup = await fileSystem.exists(backupPath)
  if (!hasBackup) return false

  if (hasTarget) {
    // 新库已经就位，只剩清理没做完，备份是多余的
    await fileSystem.unlink(backupPath)
    return false
  }

  await fileSystem.moveFile(backupPath, targetPath)
  return true
}
