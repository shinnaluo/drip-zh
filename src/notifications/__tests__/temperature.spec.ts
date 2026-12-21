import { LocalDate } from '@js-joda/core'
import notifee, { RepeatFrequency } from 'react-native-notify-kit'
import i18n from '../../i18n/i18n'
import { temperatureTrackingCategoryObservable } from '../../local-storage'
import { updateTemperatureReminder } from '../temperature'

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  getAllKeys: jest.fn(),
}))

// 排程前要问一句「今天记过体温没有」，Realm 在测试环境加载不了
const mockTemperatureDays: { date: string }[] = []
jest.mock('@/db', () => ({
  getTemperatureDaysSortedByDate: () => mockTemperatureDays,
}))

const mockedNotifee = notifee as jest.Mocked<typeof notifee>

const scheduledCalls = () => mockedNotifee.createTriggerNotification.mock.calls

describe('updateTemperatureReminder', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // 默认开着体温记录：老用例都是「能排上」的前提
    temperatureTrackingCategoryObservable.set(true)
    // 默认今天还没记过体温
    mockTemperatureDays.length = 0
    // 2025-01-15 09:00 Europe/Berlin
    jest
      .spyOn(Date, 'now')
      .mockReturnValue(new Date('2025-01-15T08:00:00.000Z').getTime())
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  // 早上 06:00 记完体温，07:00 那一响还立着的话只会让人以为没存上
  it("skips today once today's temperature is already recorded", async () => {
    // Arrange
    mockTemperatureDays.push({ date: LocalDate.now().toString() })

    // Act
    await updateTemperatureReminder({ enabled: true, time: '10:00' })

    // Assert 今天 10:00（Berlin 现在 09:00）本来该排在今天，现在排到明天
    const [, trigger] = scheduledCalls()[0]
    expect(trigger).toMatchObject({
      timestamp: new Date('2025-01-16T09:00:00.000Z').getTime(),
      repeatFrequency: RepeatFrequency.DAILY,
    })
  })

  it('does not schedule while temperature tracking is turned off', async () => {
    // Arrange 用户在「记录项目」里关掉了体温，但提醒开关还留着
    temperatureTrackingCategoryObservable.set(false)

    // Act
    await updateTemperatureReminder({ enabled: true, time: '10:00' })

    // Assert
    expect(notifee.cancelNotification).toHaveBeenCalledWith('temperature')
    expect(notifee.createTriggerNotification).not.toHaveBeenCalled()
  })

  it('schedules again once temperature tracking is back on', async () => {
    // Arrange
    temperatureTrackingCategoryObservable.set(true)

    // Act
    await updateTemperatureReminder({ enabled: true, time: '10:00' })

    // Assert
    expect(scheduledCalls()).toHaveLength(1)
  })

  it('only cancels when the reminder is disabled', async () => {
    // Act
    await updateTemperatureReminder({ enabled: false, time: '09:00' })

    // Assert
    expect(notifee.cancelNotification).toHaveBeenCalledWith('temperature')
    expect(notifee.createTriggerNotification).not.toHaveBeenCalled()
  })

  it.each([
    {
      time: '08:00',
      expectedTimestamp: 1737010800000, // 2025-01-16 08:00 Europe/Berlin
      expected: 'schedules for the next day when the time has passed',
    },
    {
      time: '10:00',
      expectedTimestamp: 1736931600000, // 2025-01-15 10:00 Europe/Berlin
      expected: 'schedules for the same day when the time is ahead',
    },
  ])('$expected', async ({ time, expectedTimestamp }) => {
    // Act
    await updateTemperatureReminder({ enabled: true, time })

    // Assert
    const [, trigger] = scheduledCalls()[0]
    expect(trigger).toMatchObject({
      timestamp: expectedTimestamp,
      repeatFrequency: RepeatFrequency.DAILY,
    })
  })

  // 只保留中文包，断言直接用当前语言包的文案：
  // 改文案时这里不会假失败，但文案被误删/键名写错会立刻红
  it('uses the Chinese reminder texts', async () => {
    // Arrange
    await i18n.changeLanguage('zh-CN')

    // Act
    await updateTemperatureReminder({ enabled: true, time: '10:00' })

    // Assert
    const [notification] = scheduledCalls()[0]
    expect(notification.title).toBe(
      i18n.t('sideMenu.settings.reminders.temperatureReminder.title')
    )
    expect(notification.body).toBe(
      i18n.t('sideMenu.settings.reminders.temperatureReminder.notification')
    )
    expect(notifee.createChannel).toHaveBeenCalledWith(
      expect.objectContaining({
        name: i18n.t('notifications.temperature.channelName'),
      })
    )
  })
})
