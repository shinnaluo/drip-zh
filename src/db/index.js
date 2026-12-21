import { Realm } from 'realm'
import { LocalDate, ChronoUnit } from '@js-joda/core'
import * as fs from '@dr.pogodin/react-native-fs'

import schemas from './schemas'
import cycleModule from '../lib/cycle'
import maybeSetNewCycleStart from '../lib/set-new-cycle-start'
import {
  ENCRYPTION_BACKUP_FILE,
  ENCRYPTION_COPY_FILE,
  replaceFileWithBackup,
  restoreBackupIfMissing,
  siblingPath,
} from '../lib/db-file-swap'
import { SYMPTOMS } from '../config'
import {
  AUTO_FILLED_BLEEDING_VALUE,
  dropsAutoFilledDays,
  periodFillDates,
  shouldClearPeriodEnd,
} from '../lib/period-fill'
import {
  periodEndObservable,
  periodLengthObservable,
  savePeriodEnd,
} from '../local-storage'
import { isDeletableEmptyDay } from '../lib/empty-cycle-day'

let db
let checkIsMensesStart
let getMensesDaysRightAfter

// 查询缓存：cycleModule() 每次调用都会取这三个列表，
// 图表一类页面按列取，等于同一份数据被反复查几百次。
// Realm Results 是活对象，写入后 bump 版本号即可让缓存失效。
let dbVersion = 0
let queryCache = {
  version: -1,
  bleeding: null,
  starts: null,
  days: null,
  temperatures: null,
  symptoms: null,
}

// 供 cycleModule 之类的调用方判断「数据是否变过」，避免重复构建
export function getDbVersion() {
  return dbVersion
}

function writeDb(callback) {
  const result = db.write(callback)
  dbVersion += 1
  return result
}

export async function openDb(hash) {
  // 上一次换密钥如果没走完（比如中途被杀），正式路径可能是空的、
  // 备份还躺在 encryption-switch.realm 里。必须先放回去，
  // 否则下面的 Realm.open 会在空路径上新建一个空库，数据看着就没了。
  await restoreBackupIfMissing({
    targetPath: Realm.defaultPath,
    backupPath: siblingPath(Realm.defaultPath, ENCRYPTION_BACKUP_FILE),
    fileSystem: fs,
  })

  const realmConfig = {}
  if (hash) {
    realmConfig.encryptionKey = hashToInt8Array(hash)
  }

  // perform migrations if necessary
  // we open the db temporarily, to get the schema version even if the db is encrypted
  let tempConnection
  try {
    tempConnection = await Realm.open(realmConfig)
  } catch (err) {
    const msg = err.toString().toLowerCase()
    const isEncryptionError =
      msg.includes('decrypt') ||
      msg.includes('mnemonic') ||
      msg.includes('encrypted realm file') ||
      msg.includes('encryption key was supplied')

    if (isEncryptionError) return false

    throw err
  }

  let nextSchemaIndex = Realm.schemaVersion(
    tempConnection.path || Realm.defaultPath
  )
  tempConnection.close()

  while (nextSchemaIndex < schemas.length - 1) {
    const tempConfig = {
      ...realmConfig,
      ...schemas[nextSchemaIndex++],
    }
    const migratedRealm = await Realm.open(tempConfig)
    migratedRealm.close()
  }

  // open the Realm with the latest schema
  const latestSchemaConfig = {
    ...realmConfig,
    ...schemas[schemas.length - 1],
  }
  const connection = await Realm.open(latestSchemaConfig)

  db = connection
  // 换了连接：旧缓存里的 Results 属于上一个 Realm 实例，必须丢弃
  dbVersion += 1
  queryCache = {
    version: dbVersion,
    bleeding: null,
    starts: null,
    days: null,
    temperatures: null,
    symptoms: null,
  }
  const cycle = cycleModule()
  checkIsMensesStart = cycle.isMensesStart
  getMensesDaysRightAfter = cycle.getMensesDaysRightAfter
  return true
}

// 后台超时重新上锁时调用：关掉连接并把缓存标记失效。
// 不关连接的话「重新上锁」只是遮住了界面，输任意密码都会 openDb 成功。
export function closeDb() {
  if (!db) return
  try {
    db.close()
  } catch {
    // 已经关过就忽略
  }
  db = undefined
  checkIsMensesStart = undefined
  getMensesDaysRightAfter = undefined
  dbVersion += 1
  queryCache = {
    version: -1,
    bleeding: null,
    starts: null,
    days: null,
    temperatures: null,
    symptoms: null,
  }
}

export function mapRealmObjToJsObj(realmObj) {
  return realmObj ? JSON.parse(JSON.stringify(realmObj)) : realmObj
}

export function getBleedingDaysSortedByDate() {
  if (queryCache.version === dbVersion && queryCache.bleeding) {
    return queryCache.bleeding
  }
  const bleeding = db
    .objects('CycleDay')
    .filtered('bleeding != null')
    .sorted('date', true)
  queryCache = { ...queryCache, version: dbVersion, bleeding }
  return bleeding
}

/**
 * Get all symptoms that have at least one data point in the database
 * @returns {string[]} List of filtered symptoms
 */
export function getSymptomsWithData() {
  if (queryCache.version === dbVersion && queryCache.symptoms) {
    return queryCache.symptoms
  }
  const symptoms = SYMPTOMS.filter((symptom) => {
    const cycleDaysWithSymptom = db
      .objects('CycleDay')
      .filtered(`${symptom} != null`)
    return !cycleDaysWithSymptom.isEmpty()
  })
  queryCache = { ...queryCache, version: dbVersion, symptoms }
  return symptoms
}

export function getTemperatureDaysSortedByDate() {
  if (queryCache.version === dbVersion && queryCache.temperatures) {
    return queryCache.temperatures
  }
  const temperatures = db
    .objects('CycleDay')
    .filtered('temperature != null')
    .sorted('date', true)
  queryCache = { ...queryCache, version: dbVersion, temperatures }
  return temperatures
}

export function getCycleDaysSortedByDate() {
  if (queryCache.version === dbVersion && queryCache.days) {
    return queryCache.days
  }
  const cycleDays = db.objects('CycleDay').sorted('date', true)
  queryCache = { ...queryCache, version: dbVersion, days: cycleDays }
  return cycleDays
}

export function getCycleStartsSortedByDate() {
  if (queryCache.version === dbVersion && queryCache.starts) {
    return queryCache.starts
  }
  const starts = db
    .objects('CycleDay')
    .filtered('isCycleStart = true')
    .sorted('date', true)
  queryCache = { ...queryCache, version: dbVersion, starts }
  return starts
}
// 是否有任何体温/黏液/宫颈数据。没有的话 sympto 会把这个周期
// 一直判成「易孕期」，跟受孕概率卡的数字互相矛盾，所以直接不显示判定。
export function hasFertilitySymptoms() {
  const day = db
    .objects('CycleDay')
    .filtered('temperature != null || mucus != null || cervix != null')
  return !day.isEmpty()
}

// 未来日期一律不可写：日历允许翻到以后，但把「明天流血」存进去
// 会被标成新周期起点，算出的周期长度是负数，预测中心直接被打乱
export function isFutureDate(date) {
  return date > LocalDate.now().toString()
}

// 删掉记录后这一行如果什么都不剩了，就把整行删掉：留着它会让统计页的
// 「记录天数」多算、导出多一整行只有日期的空行、备份的条数偏大。
// 周期起点不删（它是算周期长度/预测的锚点）。
function pruneDayIfEmpty(date) {
  const day = getCycleDay(date)
  if (!isDeletableEmptyDay(day)) return
  writeDb(() => {
    db.delete(day)
  })
}

export function saveSymptom(symptom, date, val) {
  // 备注不算生理记录：写「下周三复查」这类未来提醒是正常用法，
  // 它也不进周期计算，所以只拦其它症状
  if (symptom !== 'note' && isFutureDate(date)) return false

  let cycleDay = getCycleDay(date)
  if (!cycleDay) cycleDay = createCycleDay(date)
  // 编辑已有起点的经量不算「新的一次开始」：不然只改个流量，
  // 被「提前结束」清掉的后几天会被重新补回来，结束标记也一起失效
  const wasCycleStart = !!cycleDay.isCycleStart
  let isNewPeriodStarted = false

  // 起点那天的经量被删掉/标成「不适用」时，先撤销这次自动补出来的日子，
  // 否则它们没有起点，会被重算成一次新的周期起点
  const dropsAutoFilled = dropsAutoFilledDays({
    symptom,
    wasCycleStart,
    value: val,
  })
  if (dropsAutoFilled) {
    clearAutoFilledPeriod(date)
    savePeriodEnd(null).catch(() => {})
  }

  writeDb(() => {
    if (symptom === 'bleeding') {
      const mensesDaysAfter = getMensesDaysRightAfter(cycleDay)
      maybeSetNewCycleStart({
        val,
        cycleDay,
        mensesDaysAfter,
        checkIsMensesStart,
      })
      // 标了「这次开始」：把后面到今天为止的日子一并记成经期。
      // 以前只标那一天，忘了一天就记一天，日历上永远是一根单点
      if (!wasCycleStart && cycleDay.isCycleStart) {
        autoFillPeriodDays(cycleDay)
        isNewPeriodStarted = true
      }
    } else {
      cycleDay[symptom] = val
    }
  })

  // 新的一次经期开始了，上一次「提前结束」的记录才失效。
  // 补记更早的历史经期不该抹掉当前这次的结束标记
  if (
    isNewPeriodStarted &&
    shouldClearPeriodEnd({
      startDate: date,
      endedOn: periodEndObservable.value,
    })
  ) {
    savePeriodEnd(null).catch(() => {})
  }

  pruneDayIfEmpty(date)
}

// 起点之后要补的日子：只补到今天为止、只补空着的日子。
// 未来日期不写库——未来出血会被当成新的周期起点，周期长度算成负数
function autoFillPeriodDays(startDay) {
  const dates = periodFillDates({
    start: startDay.date,
    length: periodLengthObservable.value,
    today: LocalDate.now().toString(),
  })

  dates.forEach((date) => {
    let day = getCycleDay(date)
    // 已经记过的（含用户填过流量、标过「不适用」的）一律不覆盖
    if (day && day.bleeding && (day.bleeding.value || day.bleeding.exclude)) {
      return
    }
    if (!day) day = db.create('CycleDay', { date, isCycleStart: false })
    day.bleeding = { value: AUTO_FILLED_BLEEDING_VALUE, exclude: false }
  })
}

// 用户点了「经期到这天结束」：这一天之后被补出来的经期日清掉，
// 并记住这次经期结束在哪天，日历不再往后画「预计经期」
export function endPeriodOn(date) {
  const latestStart = getCycleStartsSortedByDate()[0]
  if (!latestStart) return false

  // 这一整段经期里排在这天之后的出血日都要撤。默认天数只决定「自动补几天」，
  // 用户手记过的长经期（比如 8 天）在第 3 天结束，后面 4—8 天同样得清掉，
  // 以前只清默认天数窗口内的那几天，超出窗口的会留在日历上
  const toClear = (getMensesDaysRightAfter(latestStart) || [])
    .map((day) => day.date)
    .filter((dayDate) => dayDate > date)

  if (toClear.length) {
    writeDb(() => {
      toClear.forEach((dayDate) => {
        const day = getCycleDay(dayDate)
        if (!day || !day.bleeding) return
        day.isCycleStart = false
        day.bleeding = null
      })
    })
  }

  savePeriodEnd(date).catch(() => {})

  // 清出血后那些天可能什么都不剩了（只记过经量的日子），
  // 留着就是统计/导出/备份里的空行，顺手清掉
  toClear.forEach(pruneDayIfEmpty)
  return true
}

// 「开始经期」被撤销时要连补出来的那些天一起撤：
// 只撤单天的话，后面会留下一段没人认领的经期
export function clearAutoFilledPeriod(startDate) {
  const toClear = periodFillDates({
    start: startDate,
    length: periodLengthObservable.value,
    today: LocalDate.now().toString(),
  }).filter((dayDate) => {
    const day = getCycleDay(dayDate)
    return (
      day &&
      day.bleeding &&
      !day.bleeding.exclude &&
      day.bleeding.value === AUTO_FILLED_BLEEDING_VALUE
    )
  })

  if (!toClear.length) return
  writeDb(() => {
    toClear.forEach((dayDate) => {
      const day = getCycleDay(dayDate)
      if (!day) return
      // 出血没了，这一天就不再是周期起点：只清出血不清标记的话，
      // 会留下一个「没有出血记录却算作周期开始」的幽灵起点，
      // 统计的周期次数、周期长度和预测都会被它带偏
      day.isCycleStart = false
      day.bleeding = null
    })
  })

  toClear.forEach(pruneDayIfEmpty)
}

// 清除某天的某类记录（用于「撤销」），经期会顺带重算周期起点
export function clearSymptom(symptom, date) {
  if (symptom !== 'note' && isFutureDate(date)) return
  const cycleDay = getCycleDay(date)
  if (!cycleDay) return

  // 撤掉的这一天要是「提前结束」的落点、或者就是这次经期的起点，
  // 结束标记就失去了依据：留着它会把后面本该露出来的预计经期继续压住
  const dropsPeriodEnd =
    symptom === 'bleeding' &&
    (cycleDay.isCycleStart || periodEndObservable.value === date)

  writeDb(() => {
    if (symptom === 'bleeding') {
      const mensesDaysAfter = getMensesDaysRightAfter(cycleDay)
      maybeSetNewCycleStart({
        val: null,
        cycleDay,
        mensesDaysAfter,
        checkIsMensesStart,
      })
    } else {
      cycleDay[symptom] = null
    }
  })

  if (dropsPeriodEnd) savePeriodEnd(null).catch(() => {})

  pruneDayIfEmpty(date)
}

// 只在「整库导入」之后调用：导入前库已清空，所以只需要把起点补标上，
// 不需要清理旧的 false。如果以后要在增量编辑里复用，必须先清空所有
// isCycleStart 再重标，否则被删改的出血日会留下幽灵周期起点。
export function updateCycleStartsForAllCycleDays() {
  writeDb(() => {
    getBleedingDaysSortedByDate().forEach((day) => {
      if (checkIsMensesStart(day)) {
        day.isCycleStart = true
      }
    })
  })
}

export function createCycleDay(dateString) {
  let result
  writeDb(() => {
    result = db.create('CycleDay', {
      date: dateString,
      isCycleStart: false,
    })
  })
  return result
}

export function getCycleDay(dateString) {
  return db.objectForPrimaryKey('CycleDay', dateString)
}

export function getPreviousTemperatureForDate(date) {
  const targetDate = LocalDate.parse(date)
  const winner = getTemperatureDaysSortedByDate().find((candidate) => {
    return LocalDate.parse(candidate.date).isBefore(targetDate)
  })
  if (!winner) return null
  return winner.temperature.value
}

function tryToCreateCycleDayFromImport(day, i) {
  try {
    // we cannot know this yet, gets detected afterwards
    day.isCycleStart = false
    db.create('CycleDay', day)
  } catch (err) {
    const msg = `Line ${i + 1}(${day.date}): ${err.message}`
    throw new Error(msg)
  }
}

/**
 * Get the amount of days since the oldest cycle day.
 * @returns {number}
 */
export function getAmountOfCycleDays() {
  const cycleDays = db.objects('CycleDay').sorted('date', false)
  if (cycleDays.isEmpty()) return 0

  const oldestCycleDay = cycleDays[0]
  const today = LocalDate.now()
  const oldestAsLocalDate = LocalDate.parse(oldestCycleDay.date)
  return oldestAsLocalDate.until(today, ChronoUnit.DAYS)
}

export function getSchema() {
  return db.schema.reduce((acc, curr) => {
    acc[curr.name] = curr.properties
    return acc
  }, {})
}

export function tryToImportWithDelete(cycleDays) {
  writeDb(() => {
    db.delete(db.objects('CycleDay'))
    cycleDays.forEach(tryToCreateCycleDayFromImport)
  })
  // 整库换掉了，旧数据那次经期的「提前结束」不该管到新导入的记录
  savePeriodEnd(null).catch(() => {})
}

export function tryToImportWithoutDelete(cycleDays) {
  writeDb(() => {
    cycleDays.forEach((day, i) => {
      const existing = getCycleDay(day.date)
      if (existing) db.delete(existing)
      tryToCreateCycleDayFromImport(day, i)
    })
  })
}

export async function changeDbEncryption(hash) {
  const targetPath = db.path
  const copyPath = siblingPath(targetPath, ENCRYPTION_COPY_FILE)
  const backupPath = siblingPath(targetPath, ENCRYPTION_BACKUP_FILE)

  // 清掉上一次可能留下的残留
  if (await fs.exists(copyPath)) await fs.unlink(copyPath)

  if (hash) {
    const key = hashToInt8Array(hash)
    db.writeCopyTo({ path: copyPath, encryptionKey: key })
  } else {
    db.writeCopyTo({ path: copyPath })
  }
  // 用 closeDb 而不是 db.close：连缓存和派生函数一起失效
  closeDb()

  // 先把旧库改名，再让新库顶上；顶替失败就回滚
  await replaceFileWithBackup({
    targetPath,
    copyPath,
    backupPath,
    fileSystem: fs,
  })
}

export function isDbEmpty() {
  return db.isEmpty
}

export async function deleteDbAndOpenNew() {
  const exists = await fs.exists(Realm.defaultPath)
  if (exists) await fs.unlink(Realm.defaultPath)
  // 「清空全部数据」必须把换密钥用的备份也一起清掉，
  // 否则万一上一次换密钥崩在中途，openDb 的恢复会把旧库放回来
  const backupPath = siblingPath(Realm.defaultPath, ENCRYPTION_BACKUP_FILE)
  if (await fs.exists(backupPath)) await fs.unlink(backupPath)
  // 记录全没了，这次经期的「提前结束」标记也失去依据
  await savePeriodEnd(null)
  await openDb()
}

export function clearDb() {
  writeDb(() => {
    db.deleteAll()
  })
  // 清空数据后「提前结束」的落点已经没有任何记录可依，
  // 留着它会把以后重新记的经期继续压住
  savePeriodEnd(null).catch(() => {})
}

function hashToInt8Array(hash) {
  const key = new Uint8Array(64)
  for (let i = 0; i < key.length; i++) {
    const twoDigitHex = hash.slice(i * 2, i * 2 + 2)
    key[i] = parseInt(twoDigitHex, 16)
  }
  return key
}
