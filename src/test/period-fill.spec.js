import fs from 'fs'
import path from 'path'

import {
  canEndPeriodOn,
  dropsAutoFilledDays,
  estimatedPeriodDates,
  isRecordedBleeding,
  periodEndToRestore,
  periodFillDates,
  shouldClearPeriodEnd,
  toPeriodLength,
} from '../lib/period-fill'

// 「标了这次开始之后，后面几天也算经期」这套日期换算：
// 写库只到今天（未来出血会被判成新的周期起点），未来几天只画在日历上
describe('默认经期天数的日期换算', () => {
  test('天数只接受 1—10，坏值回落到默认 5', () => {
    expect(toPeriodLength(undefined)).toBe(5)
    expect(toPeriodLength('abc')).toBe(5)
    expect(toPeriodLength(0)).toBe(1)
    expect(toPeriodLength(99)).toBe(10)
    expect(toPeriodLength(4)).toBe(4)
  })

  test('起点之后只补到今天为止', () => {
    expect(
      periodFillDates({ start: '2026-12-14', length: 5, today: '2026-12-17' })
    ).toEqual(['2026-12-15', '2026-12-16', '2026-12-17'])
  })

  test('今天才开始就一天都不补（未来不写库）', () => {
    expect(
      periodFillDates({ start: '2026-12-17', length: 5, today: '2026-12-17' })
    ).toEqual([])
  })

  test('补的天数不会超过默认经期天数', () => {
    expect(
      periodFillDates({ start: '2026-12-01', length: 3, today: '2026-12-17' })
    ).toEqual(['2026-12-02', '2026-12-03'])
  })

  test('预计经期只覆盖今天之后、本次经期结束之前', () => {
    expect(
      estimatedPeriodDates({
        start: '2026-12-17',
        length: 5,
        today: '2026-12-17',
      })
    ).toEqual(['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21'])
  })

  test('已经提前结束的经期不再往后铺', () => {
    expect(
      estimatedPeriodDates({
        start: '2026-12-14',
        length: 5,
        today: '2026-12-15',
        endedOn: '2026-12-15',
      })
    ).toEqual([])
  })

  test('上一次经期的结束日不会管到新一次经期', () => {
    // endedOn 早于起点：说明那是上一个周期的记录，直接忽略
    expect(
      estimatedPeriodDates({
        start: '2026-12-17',
        length: 4,
        today: '2026-12-17',
        endedOn: '2026-11-20',
      })
    ).toEqual(['2026-12-18', '2026-12-19', '2026-12-20'])
  })

  test('只有后面还有经期日子的那天才能「到这天结束」', () => {
    const start = '2026-12-14'
    const today = '2026-12-17'
    expect(
      canEndPeriodOn({ date: '2026-12-15', start, length: 5, today })
    ).toBe(true)
    // 最后一天（今天）后面没得结束
    expect(
      canEndPeriodOn({ date: '2026-12-17', start, length: 5, today })
    ).toBe(false)
    // 手记的长经期（记到 12-19）比默认 5 天还长：12-18 这天也该能点结束
    expect(
      canEndPeriodOn({
        date: '2026-12-18',
        start,
        length: 5,
        today: '2026-12-19',
        lastBleedingDate: '2026-12-19',
      })
    ).toBe(true)
    // 默认 4 天（12-14…12-17）、也只记到 12-17：12-17 后面没得结束
    expect(
      canEndPeriodOn({
        date: '2026-12-17',
        start,
        length: 4,
        today: '2026-12-19',
        lastBleedingDate: '2026-12-17',
      })
    ).toBe(false)
    // 不在这次经期里
    expect(
      canEndPeriodOn({ date: '2026-12-13', start, length: 5, today })
    ).toBe(false)
    // 还没开始的那天也不能当结束日
    expect(
      canEndPeriodOn({
        date: '2026-12-18',
        start,
        length: 5,
        today: '2026-12-18',
      })
    ).toBe(false)
  })
})

// 这几个入口串起来才叫「自动后续包括今天」：
// 起点写库 → 补后面几天 → 日历铺预计 → 能提前结束
describe('提前结束要清整段经期', () => {
  const read = (relativePath) =>
    fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8')
  const db = read('db/index.js')
  const endBlock = db.slice(db.indexOf('export function endPeriodOn'))

  test('清的是这一整段经期里排在结束日之后的出血日', () => {
    expect(endBlock).toContain('getMensesDaysRightAfter(latestStart)')
    expect(endBlock.slice(0, endBlock.indexOf('savePeriodEnd'))).not.toContain(
      'periodFillDates'
    )
  })
})

describe('整库被清空或替换时要重置结束标记', () => {
  const read = (relativePath) =>
    fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8')
  const db = read('db/index.js')
  const grab = (name) => {
    const start = db.indexOf(`export function ${name}`)
    const asyncStart = db.indexOf(`export async function ${name}`)
    const from = start === -1 ? asyncStart : start
    return db.slice(from, db.indexOf('\n}', from))
  }

  test('清空、删库重开、整库导入三处都会清', () => {
    expect(grab('clearDb')).toContain('savePeriodEnd(null)')
    expect(grab('deleteDbAndOpenNew')).toContain('savePeriodEnd(null)')
    expect(grab('tryToImportWithDelete')).toContain('savePeriodEnd(null)')
  })
})

describe('补记历史经期不该抹掉当前结束标记', () => {
  test('只有新起点不早于结束日时才清', () => {
    expect(
      shouldClearPeriodEnd({ startDate: '2026-12-14', endedOn: '2026-12-16' })
    ).toBe(false)
    expect(
      shouldClearPeriodEnd({ startDate: '2026-12-16', endedOn: '2026-12-16' })
    ).toBe(true)
    expect(
      shouldClearPeriodEnd({ startDate: '2027-01-12', endedOn: '2026-12-16' })
    ).toBe(true)
    // 没有结束标记就没什么可清
    expect(
      shouldClearPeriodEnd({ startDate: '2026-12-14', endedOn: null })
    ).toBe(false)
  })
})

describe('编辑起点不该重铺经期', () => {
  const read = (relativePath) =>
    fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8')
  const db = read('db/index.js')
  const block = db.slice(db.indexOf('export function saveSymptom'))
  const body = block.slice(0, block.indexOf('export function', 10))

  test('只有这一天刚变成起点时才自动补齐', () => {
    expect(body).toContain('const wasCycleStart = !!cycleDay.isCycleStart')
    expect(body).toContain('if (!wasCycleStart && cycleDay.isCycleStart)')
  })
})

describe('删掉起点那天的经量要连带撤掉补出来的经期', () => {
  test('删空、标不适用都算，改流量不算', () => {
    expect(
      dropsAutoFilledDays({
        symptom: 'bleeding',
        wasCycleStart: true,
        value: null,
      })
    ).toBe(true)
    expect(
      dropsAutoFilledDays({
        symptom: 'bleeding',
        wasCycleStart: true,
        value: { value: 1, exclude: true },
      })
    ).toBe(true)
    expect(
      dropsAutoFilledDays({
        symptom: 'bleeding',
        wasCycleStart: true,
        value: { value: 3, exclude: false },
      })
    ).toBe(false)
  })

  test('不是起点那天、不是经量，都不用撤', () => {
    expect(
      dropsAutoFilledDays({
        symptom: 'bleeding',
        wasCycleStart: false,
        value: null,
      })
    ).toBe(false)
    expect(
      dropsAutoFilledDays({
        symptom: 'mucus',
        wasCycleStart: true,
        value: null,
      })
    ).toBe(false)
  })

  test('写库前先撤补出来的日子，并清掉「提前结束」', () => {
    const db = fs.readFileSync(
      path.join(__dirname, '..', 'db/index.js'),
      'utf8'
    )
    const block = db.slice(db.indexOf('export function saveSymptom'))
    const body = block.slice(0, block.indexOf('export function', 10))
    const guard = body.indexOf('dropsAutoFilledDays({')
    expect(guard).toBeGreaterThan(-1)
    expect(body.indexOf('clearAutoFilledPeriod(date)')).toBeGreaterThan(guard)
    expect(body.indexOf('savePeriodEnd(null)')).toBeGreaterThan(guard)
    // 撤销补出来的日子必须发生在写库之前，否则新起点先落库又被打回去
    expect(body.indexOf('clearAutoFilledPeriod(date)')).toBeLessThan(
      body.indexOf('writeDb(')
    )
  })
})

describe('撤销要连带撤掉结束标记', () => {
  const read = (relativePath) =>
    fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8')
  const db = read('db/index.js')
  const block = db.slice(db.indexOf('export function clearSymptom'))
  const body = block.slice(0, block.indexOf('export function', 10))

  test('撤掉起点或结束日那天的出血，会清掉「提前结束」', () => {
    expect(body).toContain('dropsPeriodEnd')
    expect(body).toContain('cycleDay.isCycleStart')
    expect(body).toContain('periodEndObservable.value === date')
    expect(body).toContain('savePeriodEnd(null)')
  })
})

describe('默认经期天数的接线', () => {
  const read = (relativePath) =>
    fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8')

  test('记经期起点后会补后面几天，并能撤销', () => {
    const db = read('db/index.js')
    expect(db).toContain('autoFillPeriodDays(cycleDay)')
    expect(db).toContain('export function endPeriodOn')
    expect(db).toContain('export function clearAutoFilledPeriod')
  })

  test('经量编辑页能「经期到这天结束」', () => {
    const view = read('components/cycle-day/symptom-edit-view.tsx')
    expect(view).toContain('canEndPeriodOn')
    expect(view).toContain("t('cycleDay.periodEnd.action')")
    expect(view).toContain('endPeriodOn(date)')
    // 结束日按「实际记到的最后一天」算，不能只看默认天数
    expect(view).toContain('getBleedingDaysSortedByDate')
    expect(view).toContain('lastBleedingDate')
  })

  test('日历把还没到的经期日画成预计经期', () => {
    const calendar = read('components/calendar.js')
    expect(calendar).toContain('estimatedPeriodDates')
    expect(calendar).toContain('estimated={!!estimatedByDate[date.dateString]}')
    expect(calendar).toContain("t('calendar.legend.estimated')")
  })

  test('设置里能改默认经期天数', () => {
    const setting = read(
      'components/settings/customization/sections/period-prediction.js'
    )
    expect(setting).toContain('savePeriodLength')
    expect(setting).toContain('PERIOD_LENGTH_OPTIONS')
  })

  test('撤销只还原被清掉的结束标记，本来没有或没变就不动', () => {
    // 误记新经期把 12-05 的结束标记清空了 → 撤销要还回去
    expect(periodEndToRestore({ before: '2026-12-05', after: null })).toBe(
      '2026-12-05'
    )
    // 结束标记本来就是空的，撤销不该凭空写一个
    expect(periodEndToRestore({ before: null, after: null })).toBe(null)
    // 撤销前后都还是那天，没有要还原的东西
    expect(
      periodEndToRestore({ before: '2026-12-05', after: '2026-12-05' })
    ).toBe(null)
  })
})

describe('自动补齐不覆盖已经记过的经量', () => {
  const read = (relativePath) =>
    fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8')

  test('点滴出血的值是 0，也算记过', () => {
    // 出血量四档：0 点滴、1 少、2 中等、3 多。
    // 按真假判断会把 0 当成「没记」，用户记的点滴出血就被补成中等
    expect(isRecordedBleeding({ value: 0, exclude: false })).toBe(true)
    expect(isRecordedBleeding({ value: 1, exclude: false })).toBe(true)
    expect(isRecordedBleeding({ value: 2, exclude: false })).toBe(true)
    // 标了「不适用」的当然也算记过
    expect(isRecordedBleeding({ value: 0, exclude: true })).toBe(true)
  })

  test('没记过的日子照旧要补', () => {
    expect(isRecordedBleeding(null)).toBe(false)
    expect(isRecordedBleeding(undefined)).toBe(false)
  })

  test('补齐那一步用的是这套判断，不是按真假', () => {
    const db = read('db/index.js')
    const block = db.slice(db.indexOf('function autoFillPeriodDays'))
    const body = block.slice(0, block.indexOf('export function', 10))
    expect(body).toContain('isRecordedBleeding(day.bleeding)')
    expect(body).not.toContain('day.bleeding.value ||')
  })
})
