const fs = require('fs')
const path = require('path')

const {
  getNextTemperatureReminder,
  recordedTemperatureToday,
} = require('../lib/notifications/temperature-reminder-time')

const readSource = (...segments) =>
  fs.readFileSync(path.join(__dirname, '..', ...segments), 'utf8')

// 2026-12-19 06:30 本地时间
const at = (hour, minute) =>
  new Date(2026, 11, 19, hour, minute, 0, 0).valueOf()

describe('getNextTemperatureReminder', () => {
  it('今天的时刻还没到，就排在今天', () => {
    const next = getNextTemperatureReminder('06:30', at(5, 0))

    expect(next.isTomorrow).toBe(false)
    expect(next.dateString).toBe('2026-12-19')
    expect(next.timestamp).toBe(at(6, 30))
  })

  it('今天的时刻已经过了，就排到明天同一时刻', () => {
    const next = getNextTemperatureReminder('06:30', at(7, 0))

    expect(next.isTomorrow).toBe(true)
    expect(next.dateString).toBe('2026-12-20')
    expect(next.timestamp).toBe(new Date(2026, 11, 20, 6, 30, 0, 0).valueOf())
  })

  it('正好是这一刻也算过去，排明天而不是立刻响一声', () => {
    const next = getNextTemperatureReminder('06:30', at(6, 30))

    expect(next.isTomorrow).toBe(true)
    expect(next.timestamp).toBe(new Date(2026, 11, 20, 6, 30, 0, 0).valueOf())
  })

  it('秒和毫秒一律清零，排的是整分', () => {
    const now = new Date(2026, 11, 19, 5, 0, 41, 512).valueOf()
    const next = getNextTemperatureReminder('06:30', now)

    expect(next.timestamp).toBe(at(6, 30))
  })

  it('时间格式不对就不排，不要把 NaN 塞进系统闹钟', () => {
    expect(getNextTemperatureReminder('6点半', at(5, 0))).toBeNull()
    expect(getNextTemperatureReminder('', at(5, 0))).toBeNull()
    expect(getNextTemperatureReminder(undefined, at(5, 0))).toBeNull()
    expect(getNextTemperatureReminder('24:00', at(5, 0))).toBeNull()
    expect(getNextTemperatureReminder('06:60', at(5, 0))).toBeNull()
  })

  it('今天已经记过体温，就不在今天催，直接排明天', () => {
    const next = getNextTemperatureReminder('06:30', at(5, 0), {
      recordedToday: true,
    })

    expect(next.isTomorrow).toBe(true)
    expect(next.dateString).toBe('2026-12-20')
    expect(next.timestamp).toBe(new Date(2026, 11, 20, 6, 30, 0, 0).valueOf())
  })

  it('今天没记过体温，今天的时刻又没到，仍然排今天', () => {
    const next = getNextTemperatureReminder('06:30', at(5, 0), {
      recordedToday: false,
    })

    expect(next.isTomorrow).toBe(false)
    expect(next.timestamp).toBe(at(6, 30))
  })

  it('跨天跨小时：23:59 设的提醒在 00:01 看是今天', () => {
    const next = getNextTemperatureReminder('23:59', at(0, 1))

    expect(next.isTomorrow).toBe(false)
    expect(next.dateString).toBe('2026-12-19')
  })
})

describe('排程和设置页共用同一个算法', () => {
  it('temperature.ts 不再自己用 moment 算下次时刻', () => {
    const source = readSource('notifications', 'temperature.ts')

    expect(source).toMatch(
      /import \{[^}]*getNextTemperatureReminder[^}]*\} from '[^']*temperature-reminder-time'/
    )
    expect(source).toContain(
      'getNextTemperatureReminder(reminder.time, Date.now(), {'
    )
    expect(source).not.toMatch(/from 'moment'/)
    expect(source).not.toContain('getNextTimestamp')
  })

  it('设置页印的「下次提醒」也来自这个函数', () => {
    const source = readSource(
      'components',
      'settings',
      'reminders',
      'temperature-reminder.js'
    )

    expect(source).toMatch(
      /import \{[^}]*getNextTemperatureReminder[^}]*\} from '[^']*temperature-reminder-time'/
    )
    expect(source).toContain("t('nextReminderToday'")
    expect(source).toContain("t('nextReminderTomorrow'")
  })

  it('经期提醒的槽位上限只有一份名单，设置页不再写死 3', () => {
    const periodSource = readSource('notifications', 'period.ts')
    const componentSource = readSource(
      'components',
      'settings',
      'reminders',
      'period-reminder.js'
    )
    const idsSource = readSource(
      'lib',
      'notifications',
      'period-reminder-ids.ts'
    )

    expect(idsSource).toContain("'period2'")
    expect(idsSource).toContain("'period3'")
    expect(periodSource).toMatch(/import \{ PERIOD_REMINDER_IDS \}/)
    expect(componentSource).toMatch(/import \{ PERIOD_REMINDER_IDS \}/)
    expect(componentSource).toContain(
      'maxReminders: PERIOD_REMINDER_IDS.length'
    )
    expect(componentSource).not.toContain('maxReminders: 3')
  })
})

describe('recordedTemperatureToday', () => {
  it('今天那一行有体温，就算记过了', () => {
    const days = [
      { date: '2026-12-19', temperature: { value: 36.4 } },
      { date: '2026-12-18', temperature: { value: 36.3 } },
    ]

    expect(recordedTemperatureToday(days, '2026-12-19')).toBe(true)
  })

  it('只有昨天的体温，今天没记', () => {
    const days = [{ date: '2026-12-18', temperature: { value: 36.3 } }]

    expect(recordedTemperatureToday(days, '2026-12-19')).toBe(false)
  })

  it('库还没开、拿不到记录时不能崩，按没记过处理', () => {
    expect(recordedTemperatureToday(undefined, '2026-12-19')).toBe(false)
    expect(recordedTemperatureToday([], undefined)).toBe(false)
  })

  it('排程和设置页都按「今天记过就不再今天催」走', () => {
    const scheduleSource = readSource('notifications', 'temperature.ts')
    const componentSource = readSource(
      'components',
      'settings',
      'reminders',
      'temperature-reminder.js'
    )

    expect(scheduleSource).toContain('recordedToday: recordedToday()')
    expect(componentSource).toContain('{ recordedToday }')
    // 记完体温要立刻重排，不能等下次启动
    const setupSource = readSource('notifications', 'setup-reminders.ts')
    expect(setupSource).toContain('temperatureDays.addListener(')
    expect(setupSource).toContain('onTemperatureDaysChange')
  })
})
