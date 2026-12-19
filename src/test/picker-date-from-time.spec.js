import { pickerDateFromTime } from '../lib/picker-date-from-time'

// 体温页和体温提醒页共用同一个「打开时间选择器时停在哪」的换算：
// 以前体温页不传 date，选择器永远从当前时刻开始，
// 想把已记下的 07:10 改成 07:00，得自己从「现在」往回拨
describe('时间选择器的预填时刻', () => {
  const now = new Date(2026, 5, 20, 21, 42, 0)

  test('已存的时间会被原样读成时分', () => {
    const picked = pickerDateFromTime('07:05', now)
    expect(picked.getHours()).toBe(7)
    expect(picked.getMinutes()).toBe(5)
  })

  test('没记过时间时从当前时刻开始', () => {
    expect(pickerDateFromTime(undefined, now)).toBe(now)
    expect(pickerDateFromTime('', now)).toBe(now)
    expect(pickerDateFromTime(null, now)).toBe(now)
  })

  test('坏值不猜，回落到当前时刻', () => {
    expect(pickerDateFromTime('24:00', now)).toBe(now)
    expect(pickerDateFromTime('07:70', now)).toBe(now)
    expect(pickerDateFromTime('abc', now)).toBe(now)
  })

  test('只取时分：年月日是固定占位，不跟着当前时间跑', () => {
    const picked = pickerDateFromTime('23:59', now)
    expect(picked.getFullYear()).toBe(2026)
    expect(picked.getMonth()).toBe(0)
    expect(picked.getDate()).toBe(1)
    expect(picked.getSeconds()).toBe(0)
  })
})
