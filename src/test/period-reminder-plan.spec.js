const fs = require('fs')
const path = require('path')

const {
  buildPeriodReminderPlan,
} = require('../lib/notifications/period-reminder-plan')

const at = (y, m, d, h = 0, min = 0) =>
  new Date(y, m - 1, d, h, min, 0).getTime()

const readSource = (...segments) =>
  fs.readFileSync(path.join(__dirname, '..', ...segments), 'utf8')

describe('buildPeriodReminderPlan', () => {
  const now = at(2025, 1, 1, 9)
  const predictions = [
    ['2025-01-10', '2025-01-11'],
    ['2025-02-10'],
    ['2025-03-10'],
  ]

  it('为每个未来窗口各排一条，时间 = 预计开始日减提前天数当天的提醒时间', () => {
    const plan = buildPeriodReminderPlan({
      predictions,
      advanceNoticeDays: 3,
      reminderTime: '06:00',
      now,
    })

    expect(plan.map((item) => item.index)).toEqual([0, 1, 2])
    expect(plan[0].timestamp).toBe(at(2025, 1, 7, 6))
    expect(plan[0].dateString).toBe('2025-01-07')
    expect(plan[1].timestamp).toBe(at(2025, 2, 7, 6))
    expect(plan[2].timestamp).toBe(at(2025, 3, 7, 6))
  })

  it('跳过时间已过的窗口，但保留它在预测里的序号', () => {
    // 第一个窗口的提醒时间（1/7 06:00）已经过去，只有第二个排得上
    const plan = buildPeriodReminderPlan({
      predictions,
      advanceNoticeDays: 3,
      reminderTime: '06:00',
      now: at(2025, 1, 9, 9),
    })

    // 序号必须是 1：period.ts 用它取 period2，错位会把第二个周期的提醒排成 period
    expect(plan).toHaveLength(2)
    expect(plan[0].index).toBe(1)
    expect(plan[0].timestamp).toBe(at(2025, 2, 7, 6))
  })

  it('提醒时间精确到分钟，不是只有整点', () => {
    const plan = buildPeriodReminderPlan({
      predictions: [['2025-01-10']],
      advanceNoticeDays: 0,
      reminderTime: '21:35',
      now,
    })

    expect(plan[0].timestamp).toBe(at(2025, 1, 10, 21, 35))
  })

  it('提前天数为 0 时排在预计开始当天', () => {
    const plan = buildPeriodReminderPlan({
      predictions: [['2025-01-10']],
      advanceNoticeDays: 0,
      reminderTime: '06:00',
      now,
    })

    expect(plan[0].dateString).toBe('2025-01-10')
  })

  it('最多排 maxReminders 条（排程侧只有 period/period2/period3 三个 id）', () => {
    const plan = buildPeriodReminderPlan({
      predictions,
      advanceNoticeDays: 3,
      reminderTime: '06:00',
      now,
      maxReminders: 2,
    })

    expect(plan.map((item) => item.index)).toEqual([0, 1])
  })

  it('空预测、空窗口、坏日期都不会排', () => {
    expect(
      buildPeriodReminderPlan({
        predictions: [],
        advanceNoticeDays: 3,
        reminderTime: '06:00',
        now,
      })
    ).toEqual([])

    expect(
      buildPeriodReminderPlan({
        predictions: [[], ['not-a-date'], ['2025-01-10']],
        advanceNoticeDays: 0,
        reminderTime: '06:00',
        now,
      }).map((item) => item.index)
    ).toEqual([2])
  })

  it('提醒时间写坏了就一条都不排，不排到错误的时间点', () => {
    for (const reminderTime of ['', '6', '24:00', '06:60', 'ab:cd']) {
      expect(
        buildPeriodReminderPlan({
          predictions,
          advanceNoticeDays: 3,
          reminderTime,
          now,
        })
      ).toEqual([])
    }
  })
})

describe('设置页与排程共用同一份计划', () => {
  it('period.ts 不再自己算日期，改用 buildPeriodReminderPlan', () => {
    const source = readSource('notifications', 'period.ts')

    expect(source).toContain(
      "import { buildPeriodReminderPlan } from '../lib/notifications/period-reminder-plan'"
    )
    // 以前是 moment(...).subtract(...).isAfter() 自己算一遍，两处口径会飘
    expect(source).not.toMatch(/moment\(/)
    expect(source).not.toMatch(/isAfter\(\)/)
  })

  it('设置页把「实际排到哪天 / 为什么没排上」印出来', () => {
    const source = readSource(
      'components',
      'settings',
      'reminders',
      'period-reminder.js'
    )

    expect(source).toContain('buildPeriodReminderPlan(')
    expect(source).toContain("t('nextReminder'")
    expect(source).toContain("t('reminderPassed'")
    expect(source).toContain("t('reminderNoPrediction'")
    // 孕期一条都不排，这时不能还印「下次提醒」
    expect(source).toContain('pregnancyObservable.value?.enabled')
  })

  it('权限被拒后常驻提示，而不是只弹一次框', () => {
    const source = readSource(
      'components',
      'settings',
      'reminders',
      'reminders.js'
    )

    expect(source).toContain('useNotificationPermission()')
    expect(source).toContain("t('permissionMissing')")
    expect(source).toContain('openNotificationSettings')
  })
})
