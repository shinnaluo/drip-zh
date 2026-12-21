import * as fs from '@dr.pogodin/react-native-fs'
import AsyncStorage from '@react-native-async-storage/async-storage'

import transformToCsv from '../../../lib/import-export/export-to-csv'
import {
  appendSettingsLine,
  SETTINGS_LINE_PREFIX,
  splitSettingsLine,
} from '../../../lib/import-export/settings-line'
import { getCycleDaysSortedByDate, mapRealmObjToJsObj } from '../../../db'
import { backupLimitObservable } from '../../../local-storage'
import {
  selectBackupsToPrune,
  sortBackupsDesc,
  stampOf,
} from '../../../lib/import-export/backup-retention'
import { hasRecordedSymptom } from '../../../lib/empty-cycle-day'
import { EXPORT_FILE_NAME } from './constants'

export const BACKUP_DIR = `${fs.DocumentDirectoryPath}/backups`

// 上限可在设置里改（3/5/10 份），这里始终按当前设置算
const getBackupLimit = () => backupLimitObservable.value || 3

// 这两项不进设置备份，但理由不同：
// - hasEncryption 跟「数据库是否加密」绑定，恢复回去会让 App 以为库是加密的、
//   拿一个不存在的密码去开库；
// - agreedToLicense 不是设置而是「这台设备上已经同意过许可」的凭据，
//   跟着备份跑到新设备等于替用户点了同意，所以宁可让新机上再看一次。
// 除这两项之外的 AsyncStorage 键全部原样带走（模式、提醒、外观、记录项目、
// 体温刻度、备份上限、默认经期天数、提前结束标记…）。
const SETTINGS_EXCLUDED_KEYS = ['hasEncryption', 'agreedToLicense']

// backup-YYYYMMDDTHHmmss（本地时间）。
// 精确到秒：恢复前会自动备份、手动也能点，同一分钟内两次备份
// 以前会写到同一个文件名上，前一份直接没了
function getLocalStamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0')
  return [
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`,
    `T${pad(date.getHours())}${pad(date.getMinutes())}${pad(
      date.getSeconds()
    )}`,
  ].join('')
}

export function getSettingsPath(stamp) {
  return `${BACKUP_DIR}/settings-${stamp}.json`
}

// 从备份文件名里还原出时间戳，用来配对同名设置文件
// 兼容老文件（到分钟）和新文件（到秒）；规则在 backup-retention 里单测
export function getStampFromBackupName(name) {
  return stampOf(name) || null
}

// 当前安装的全部设置快照（不含与加密绑定的两项）
export async function collectSettings() {
  const keys = (await AsyncStorage.getAllKeys()).filter(
    (key) => !SETTINGS_EXCLUDED_KEYS.includes(key)
  )
  const pairs = await AsyncStorage.multiGet(keys)
  const settings = {}
  pairs.forEach(([key, value]) => {
    settings[key] = value
  })
  return settings
}

// 备份设置（模式、提醒、外观、症状开关…）。
// 以前只导周期数据，换机恢复后所有开关都要重设。
async function backupSettings(stamp, settings) {
  await fs.writeFile(
    getSettingsPath(stamp),
    JSON.stringify({ version: 1, settings }),
    'utf8'
  )
}

// 自动备份：导入前、清空数据前、恢复前、用户手动点「现在备份」各存一份。
// 返回 { fileName, recordCount }。
//
// 没有任何周期记录时也要落一份：设置（模式、提醒、外观、记录项目）本身
// 就是要搬走的东西。以前这里只要一条记录都没有就直接 return null 跳过，
// 新装机「先把设置调好、还没记第一笔」的用户换机时设置一个也带不走，
// 手动备份还弹「已备份一份当前数据」——假成功。
export async function autoBackup() {
  // 只算真记过东西的天：删干净的旧数据还留着空行，会让「共 N 条记录」偏大
  const cycleDays = mapRealmObjToJsObj(getCycleDaysSortedByDate()).filter(
    hasRecordedSymptom
  )
  const csv = transformToCsv(cycleDays)
  // 用本地时间拼文件名：toISOString 是 UTC，列表里会显示成 8 小时前
  const stamp = getLocalStamp()

  if (!(await fs.exists(BACKUP_DIR))) await fs.mkdir(BACKUP_DIR)

  const fileName = `${EXPORT_FILE_NAME}-backup-${stamp}.csv`
  // 设置同时写进 CSV 尾部（自包含，导出的单文件也能还原设置），
  // 配对 json 仍保留，应用内恢复走 json 更直接
  const settings = await collectSettings()
  const csvWithSettings = appendSettingsLine(csv, settings)
  await fs.writeFile(`${BACKUP_DIR}/${fileName}`, csvWithSettings, 'utf8')
  await backupSettings(stamp, settings)

  await pruneBackups()

  return { fileName, recordCount: cycleDays.length }
}

// 按当前上限裁剪旧备份（连同配对的设置快照）。
// 写完新备份要调，把设置里的份数从 10 调回 3 时也要调：
// 以前只有「下一次备份」才顺手裁剪，用户把上限调小后列表长期写着
// 「已存 10 / 最多 3 份」，两个数字自相矛盾
export async function pruneBackups() {
  const files = (await listBackups()).filter((file) =>
    file.name.endsWith('.csv')
  )
  const removed = []
  for (const file of selectBackupsToPrune(files, getBackupLimit())) {
    try {
      await fs.unlink(file.path)
    } catch {
      // 单个文件删不掉不影响其余裁剪
    }
    const fileStamp = getStampFromBackupName(file.name)
    const settingsPath = fileStamp ? getSettingsPath(fileStamp) : null
    if (settingsPath && (await fs.exists(settingsPath))) {
      try {
        await fs.unlink(settingsPath)
      } catch {
        // 同上
      }
    }
    removed.push(file.name)
  }
  return removed
}

// 「清空所有数据」时配合调用：把历史备份一起清掉，只留刚刚生成的那一份安全备份。
// 以前只清数据库，3 份旧备份里还完整存着经期和房事记录。
export async function clearBackupsExcept(keepFileName) {
  const files = await listBackups()
  for (const file of files) {
    if (keepFileName && file.name === keepFileName) continue
    try {
      await removeBackup(file.path)
    } catch {
      // 单个文件删不掉不影响整体清理
    }
  }
}

// 备份列表（按时间从新到旧）
export async function listBackups() {
  if (!(await fs.exists(BACKUP_DIR))) return []
  const files = await fs.readDir(BACKUP_DIR)
  // 排序交给 backup-retention：没有 mtime 时按文件名时间戳兜底，
  // 保证「从新到旧」这份列表和裁剪用的是同一套顺序
  return sortBackupsDesc(files.filter((file) => file.name.endsWith('.csv')))
}

export async function readBackup(path) {
  return fs.readFile(path, 'utf8')
}

// 读取与某份备份配对的设置快照；老备份没有这个文件，返回 null
export async function readBackupSettings(fileName) {
  const stamp = getStampFromBackupName(fileName)
  if (!stamp) return null
  const settingsPath = getSettingsPath(stamp)
  if (!(await fs.exists(settingsPath))) return null
  try {
    const raw = await fs.readFile(settingsPath, 'utf8')
    const parsed = JSON.parse(raw)
    return parsed && parsed.settings ? parsed.settings : null
  } catch {
    return null
  }
}

// 只写回备份里出现过的键，不动当前安装特有的东西
export async function applyBackupSettings(settings) {
  const keys = Object.keys(settings).filter(
    (key) => !SETTINGS_EXCLUDED_KEYS.includes(key) && settings[key] !== null
  )
  if (!keys.length) return 0
  await AsyncStorage.multiSet(keys.map((key) => [key, settings[key]]))
  return keys.length
}

export async function removeBackup(path) {
  const exists = await fs.exists(path)
  if (exists) await fs.unlink(path)
  const stamp = getStampFromBackupName(path.split('/').pop() || '')
  const settingsPath = stamp ? getSettingsPath(stamp) : null
  if (settingsPath && (await fs.exists(settingsPath))) {
    await fs.unlink(settingsPath)
  }
}

export async function getBackupSummary() {
  const files = await listBackups()
  let bytes = 0
  const sizes = await Promise.all(
    files.map(async (file) => {
      try {
        return Number(await fs.stat(file.path)) || 0
      } catch {
        return 0
      }
    })
  )
  sizes.forEach((size) => {
    bytes += size
  })
  return { count: files.length, max: getBackupLimit(), bytes }
}

// 只读文件末尾几 KB 判断「含设置」：整份 CSV 读进内存会让备份多的机器
// 一进备份页就卡一下
export async function backupHasSettings(file) {
  try {
    const size = Number(await fs.stat(file.path))
    if (!size) return false
    const length = Math.min(size, 4096)
    const tail = await fs.read(file.path, length, size - length, 'utf8')
    if (String(tail).includes(SETTINGS_LINE_PREFIX)) return true
  } catch {
    return false
  }
  return (await readBackupSettings(file.name)) !== null
}

// 只有表头 + 设置行的备份不到 1 KB；超过这个尺寸就一定带着数据行，
// 不必为了列表把每份 CSV 都整份读进内存
const SETTINGS_ONLY_MAX_BYTES = 4096

// 「这份备份里到底有没有周期记录」。列表行提示和恢复确认文案都要用它：
// 只有设置的备份被说成「点按覆盖当前全部数据」，用户要么不敢点，
// 要么以为自己刚记的经期被换成了空的
export async function backupHasRecords(file) {
  try {
    const size = Number(await fs.stat(file.path)) || 0
    if (size > SETTINGS_ONLY_MAX_BYTES) return true
    const content = await fs.readFile(file.path, 'utf8')
    const { csv } = splitSettingsLine(String(content))
    const lines = csv.split(/\r?\n/).filter((line) => line.trim() !== '')
    // 第一行是表头，超过一行才算真有记录
    return lines.length > 1
  } catch {
    // 读不出来就按「有记录」说：宁可把确认文案说重，也不能说轻
    return true
  }
}
