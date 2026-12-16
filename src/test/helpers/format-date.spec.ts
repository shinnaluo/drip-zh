import { LocalDate } from '@js-joda/core'

import {
  dateToShortMonth,
  dateToTitle,
  getMonthNames,
  getWeekdayNames,
  humanizeDate,
} from '../../components/helpers/format-date'
import i18n from '../../i18n/i18n'

// 只保留中文包后，这些断言统一按 zh-CN 的 Intl 输出写死，
// 目的是一旦格式化逻辑或语言回落到别的 locale 能立刻发现。
describe('humanizeDate', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  test('if receives null, returns empty string', () => {
    expect(humanizeDate(null)).toEqual('')
  })

  test('if receives undefined, returns empty string', () => {
    expect(humanizeDate(undefined)).toEqual('')
  })

  test('if receives incorrectly formatted date, returns empty string', () => {
    expect(humanizeDate('abc')).toEqual('')
  })

  test('if receives correct date string, returns date in humanized format', () => {
    expect(humanizeDate('2022-01-07')).toEqual('22年1月07日')
  })

  test('if receives today, returns the today label', () => {
    expect(humanizeDate(LocalDate.now().toString())).toEqual('今天')
  })
})

describe('dateToTitle', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  test('if receives today, returns the translated today label', () => {
    expect(dateToTitle(LocalDate.now().toString())).toEqual('今天')
  })

  test('if receives another date, returns the localized title', () => {
    expect(dateToTitle('2022-01-07')).toEqual('22年1月07日周五')
  })
})

describe('dateToShortMonth', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  test('returns the short month name', () => {
    expect(dateToShortMonth('2022-10-01')).toEqual('10月')
  })
})

describe('getMonthNames', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  test('returns 12 long month names starting with January', () => {
    const result = getMonthNames('long')

    expect(result).toHaveLength(12)
    expect(result[0]).toEqual('一月')
    expect(result[11]).toEqual('十二月')
  })

  test('returns short month names for the calendar header', () => {
    const result = getMonthNames('short')

    expect(result).toHaveLength(12)
    expect(result[9]).toEqual('10月')
  })
})

describe('getWeekdayNames', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  test('returns 7 weekday names starting with Sunday', () => {
    const result = getWeekdayNames('long')

    expect(result).toHaveLength(7)
    expect(result[0]).toEqual('星期日')
    expect(result[6]).toEqual('星期六')
  })

  test('returns short weekday names for the calendar header', () => {
    const result = getWeekdayNames('short')

    expect(result).toHaveLength(7)
    expect(result[0]).toEqual('周日')
    expect(result[1]).toEqual('周一')
  })
})
