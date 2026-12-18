import { LocalDate } from '@js-joda/core'

import {
  determinePredictionText,
  getLatestCompletedBleedingLength,
  getPregnancyInfo,
  hasOnlyPastPredictions,
} from '../components/helpers/home'

// 这些函数以前内联在首页组件里，靠界面对不对来发现问题；
// 抽出来之后至少有回归测试兜住口径。
describe('home helpers', () => {
  describe('getLatestCompletedBleedingLength', () => {
    test('跳过进行中的第一个周期', () => {
      const stats = [
        { date: '2026-12-01', cycleLength: 8, bleedingLength: 9 },
        { date: '2026-11-03', cycleLength: 28, bleedingLength: 5 },
        { date: '2026-10-06', cycleLength: 28, bleedingLength: 6 },
      ]
      // 进行中周期已经报到 9 天，但还没走完，不能拿来判「经期过长」
      expect(getLatestCompletedBleedingLength(stats)).toBe(5)
    })

    test('只有一个周期时退回到它本身', () => {
      expect(
        getLatestCompletedBleedingLength([
          { date: '2026-12-01', cycleLength: 4, bleedingLength: 4 },
        ])
      ).toBe(4)
    })

    test('没有数据时返回 null', () => {
      expect(getLatestCompletedBleedingLength([])).toBeNull()
      expect(getLatestCompletedBleedingLength(undefined)).toBeNull()
    })

    test('忽略长度非法的项', () => {
      const stats = [
        { date: '2026-12-01', bleedingLength: 3 },
        { date: '2026-11-03', bleedingLength: 0 },
        { date: '2026-10-06', bleedingLength: 6 },
      ]
      expect(getLatestCompletedBleedingLength(stats)).toBe(6)
    })
  })

  describe('getPregnancyInfo', () => {
    const today = LocalDate.parse('2026-12-15')

    test('按 7 天一周折算孕周与预产期', () => {
      const info = getPregnancyInfo(
        { enabled: true, lmp: '2026-10-01' },
        today.toEpochDay()
      )
      // 10-01 → 12-15 是 75 天 = 10 周 5 天
      expect(info.week).toBe(10)
      expect(info.days).toBe(5)
      expect(info.dueDate).toBe('2027-07-08')
      expect(info.isOverdue).toBe(false)
    })

    test('过了预产期仍返回数据并给出天数', () => {
      const info = getPregnancyInfo(
        { enabled: true, lmp: '2026-01-01' },
        today.toEpochDay()
      )
      expect(info.isOverdue).toBe(true)
      expect(info.overdueDays).toBeGreaterThan(0)
    })

    test('末次月经在未来或超过 400 天时返回 null', () => {
      expect(
        getPregnancyInfo(
          { enabled: true, lmp: '2027-01-01' },
          today.toEpochDay()
        )
      ).toBeNull()
      expect(
        getPregnancyInfo(
          { enabled: true, lmp: '2024-01-01' },
          today.toEpochDay()
        )
      ).toBeNull()
      expect(
        getPregnancyInfo({ enabled: false, lmp: '2026-10-01' }, 0)
      ).toBeNull()
    })
  })

  describe('determinePredictionText', () => {
    const t = (key, options) => ({ key, options })

    test('窗口里给出具体日期而不是天数区间', () => {
      const start = LocalDate.now().plusDays(10).toString()
      const end = LocalDate.now().plusDays(30).toString()
      const center = LocalDate.now().plusDays(20).toString()

      const result = determinePredictionText(
        [{ dates: [start, center, end], center }],
        t
      )

      expect(result.key).toBe('cycleDay.bleedingPrediction.futureRange')
      expect(result.options.start).toBeTruthy()
      expect(result.options.end).toBeTruthy()
      expect(result.options.center).toBeTruthy()
    })

    test('兼容老的字符串数组入参', () => {
      const start = LocalDate.now().plusDays(10).toString()
      const end = LocalDate.now().plusDays(30).toString()

      const result = determinePredictionText([[start, end]], t)

      expect(result.key).toBe('cycleDay.bleedingPrediction.futureRange')
    })

    test('没有预测时返回提示文案', () => {
      expect(determinePredictionText([], t).key).toBe(
        'labels.bleedingPrediction.noPrediction'
      )
    })
  })

  describe('hasOnlyPastPredictions', () => {
    const today = '2026-12-18'

    test('三个窗口都过去了才算', () => {
      expect(
        hasOnlyPastPredictions(
          [
            { dates: ['2026-08-20', '2026-08-21'], center: '2026-08-20' },
            { dates: ['2026-09-24', '2026-09-25'], center: '2026-09-24' },
            { dates: ['2026-10-29', '2026-10-30'], center: '2026-10-29' },
          ],
          today
        )
      ).toBe(true)
    })

    test('只要有一个窗口没走完就不算（今天还在窗口里）', () => {
      expect(
        hasOnlyPastPredictions(
          [
            { dates: ['2026-08-20', '2026-08-21'], center: '2026-08-20' },
            { dates: ['2026-12-17', '2026-12-18'], center: '2026-12-17' },
          ],
          today
        )
      ).toBe(false)
    })

    test('没有窗口时不算（交给空态文案）', () => {
      expect(hasOnlyPastPredictions([], today)).toBe(false)
      expect(hasOnlyPastPredictions(null, today)).toBe(false)
    })
  })
})
