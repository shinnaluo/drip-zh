import csvParser from 'csvtojson'
import {
  getCycleDay,
  getSchema,
  mapRealmObjToJsObj,
  tryToImportWithDelete,
  tryToImportWithoutDelete,
  updateCycleStartsForAllCycleDays,
} from '../../db'
import getColumnNamesForCsv from './get-csv-column-names'
import replaceWithNullIfAllPropertiesAreNull from './replace-with-null'
import { splitSettingsLine } from './settings-line'
import { assertHasRows, EMPTY_IMPORT_FILE } from './assert-has-rows'
import { isWellFormedIsoDate, isValidIsoDate } from './is-valid-iso-date'
import { mergeMissingColumns } from './merge-missing-columns'
import dedupeRowsByDate from './dedupe-rows-by-date'
import { LocalDate } from '@js-joda/core'
import i18next from 'i18next'

// 解析 + 校验，但不落库：导入前的「预览」要先用它算一遍影响面，
// 免得用户点完「替换」才发现选错文件
export async function parseCsvForImport(rawCsv) {
  // 导出文件尾部带一行 #settings {...}：不摘掉会被当成数据行，
  // 解析时报「日期格式不对」，整个导入失败
  const { csv } = splitSettingsLine(rawCsv)

  const parseFuncs = {
    bool: (val) => {
      if (val.toLowerCase() === 'true') return true
      if (val.toLowerCase() === 'false') return false
      return val
    },
    int: parseNumberIfPossible,
    float: parseNumberIfPossible,
    double: parseNumberIfPossible,
    string: (val) => val,
  }

  function parseNumberIfPossible(val) {
    // Number and parseFloat catch different cases of weirdness,
    // so we test them both
    if (isNaN(Number(val)) || isNaN(parseFloat(val))) return val
    return Number(val)
  }

  const schema = getSchema()
  const config = {
    ignoreEmpty: true,
    colParser: getColumnNamesForCsv().reduce((acc, colName) => {
      const path = colName.split('.')
      const dbType = getDbType(schema.CycleDay, path)
      acc[colName] = (item) => {
        if (item === '') return null
        return parseFuncs[dbType](item)
      }
      return acc
    }, {}),
  }

  // 表头先自己校验一遍：csvtojson 的 header 回调里抛错不会变成 reject，
  // 而是变成未捕获异常，用户只会看到「导入没反应」。
  validateHeaders(getHeaderLine(csv))

  const cycleDays = await csvParser(config)
    .fromString(csv)
    .on('header', (headers) => validateHeaders(headers))
    .on('error', (error) => {
      throw error
    })

  //remove symptoms where all fields are null
  putNullForEmptySymptoms(cycleDays)

  // 同一天出现多行时先合并（保留有值的字段）：不合并的话「替换现有并导入」
  // 会在第二行同日期上撞主键，整次导入失败并弹一句英文的 Realm 报错
  const uniqueCycleDays = dedupeRowsByDate(cycleDays)
  try {
    assertHasRows(uniqueCycleDays)
  } catch {
    // 保住 code：上层要区分「这份文件只有设置快照」和「文件真的坏了」
    const error = new Error(
      i18next.t('sideMenu.settings.data.import.error.emptyFile')
    )
    error.code = EMPTY_IMPORT_FILE
    throw error
  }
  assertDatesAreValid(uniqueCycleDays)
  throwIfFutureData(uniqueCycleDays)

  return uniqueCycleDays
}

export default async function importCsv(rawCsv, deleteFirst) {
  const cycleDays = await parseCsvForImport(rawCsv)

  if (deleteFirst) {
    tryToImportWithDelete(cycleDays)
  } else {
    tryToImportWithoutDelete(
      keepColumnsTheFileDoesNotMention(cycleDays, rawCsv)
    )
  }
  updateCycleStartsForAllCycleDays()
}

// 「保留现有」时，文件整列都没带的项保留库里的原值：
// 老版本导出的 CSV 少几列，从前会把那几列在文件里的每一天上一起清空
function keepColumnsTheFileDoesNotMention(cycleDays, rawCsv) {
  const presentColumns = new Set(getImportedColumns(rawCsv))
  const allColumns = getColumnNamesForCsv()

  return cycleDays.map((row) =>
    mergeMissingColumns({
      row,
      existing: mapRealmObjToJsObj(getCycleDay(row.date)),
      presentColumns,
      allColumns,
    })
  )
}

export function getImportedColumns(rawCsv) {
  const { csv } = splitSettingsLine(rawCsv)
  return getHeaderLine(csv).filter((header) => header)
}

// 「只有表头 + 一行设置」的备份是合法文件：设置允许单独备份，
// 但导入/恢复这条路上必须把它和数据文件分开——
// 以前一律按「清空 + 导入」处理，零条记录也会先把整库删光。
export async function parseCsvForImportAllowingSettingsOnly(rawCsv) {
  try {
    const cycleDays = await parseCsvForImport(rawCsv)
    return { cycleDays, isEmpty: false }
  } catch (error) {
    if (error?.code !== EMPTY_IMPORT_FILE) throw error
    return { cycleDays: [], isEmpty: true }
  }
}

function getHeaderLine(csv) {
  const firstLine = (csv.split(/\r?\n/, 1)[0] || '').replace(/^\ufeff/, '')
  return firstLine
    .split(',')
    .map((header) => header.trim().replace(/^"|"$/g, ''))
}

function validateHeaders(headers) {
  const expectedHeaders = getColumnNamesForCsv()
  if (
    !headers.every((header) => {
      return expectedHeaders.indexOf(header) > -1
    })
  ) {
    throw new Error(
      i18next.t('sideMenu.settings.data.import.error.incorrectColumns', {
        incorrectColumns: expectedHeaders.join(),
      })
    )
  }
  // date 是唯一必需列：缺了它每一行都无从落库，
  // 以前缺列不会报错，导入「成功」但一条数据都没有。
  if (!headers.includes('date')) {
    throw new Error(
      i18next.t('sideMenu.settings.data.import.error.missingDate')
    )
  }
}

function assertDatesAreValid(cycleDays) {
  for (const day of cycleDays) {
    const date = day.date
    if (isValidIsoDate(date)) continue
    // 形状对但这一天不存在，要和「格式写错」分开说：
    // 用户看到「应为 YYYY-MM-DD」会以为自己格式没错、无从下手
    const key = isWellFormedIsoDate(date) ? 'impossibleDate' : 'badDate'
    throw new Error(
      i18next.t(`sideMenu.settings.data.import.error.${key}`, {
        date: String(date),
      })
    )
  }
}

function putNullForEmptySymptoms(data) {
  data.forEach(replaceWithNullIfAllPropertiesAreNull)
}

function getDbType(modelProperties, path) {
  const schema = getSchema()
  if (path.length === 1) return modelProperties[path[0]].type
  const modelName = modelProperties[path[0]].objectType
  return getDbType(schema[modelName], path.slice(1))
}

function throwIfFutureData(cycleDays) {
  const today = LocalDate.now().toString()
  for (const i in cycleDays) {
    const day = cycleDays[i]
    // notes are allowed for future dates but everything else isn't
    if (
      day.date > today &&
      Object.keys(day).some(
        (symptom) => symptom !== 'date' && symptom !== 'note'
      )
    ) {
      throw new Error(
        i18next.t('sideMenu.settings.data.import.error.futureEdit')
      )
    }
  }
}
