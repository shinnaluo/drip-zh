import notifee from 'react-native-notify-kit'
import {
  advanceNoticeDaysObservable,
  periodReminderObservable,
  tempReminderObservable,
} from '../../local-storage'
import { refreshReminders, setupReminders } from '../setup-reminders'

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  getAllKeys: jest.fn(),
}))

const mockAddListener = jest.fn()
const mockRemoveListener = jest.fn()
const mockTempAddListener = jest.fn()
const mockTempRemoveListener = jest.fn()
jest.mock('@/db', () => ({
  getBleedingDaysSortedByDate: () => ({
    addListener: mockAddListener,
    removeListener: mockRemoveListener,
  }),
  getTemperatureDaysSortedByDate: () => ({
    addListener: mockTempAddListener,
    removeListener: mockTempRemoveListener,
    find: () => undefined,
  }),
}))

// prediction is computed from the db
jest.mock('@/lib/cycle', () => () => ({
  getPredictedMenses: () => [],
}))

const flushPromises = () => new Promise<void>((r) => setTimeout(r, 0))

const changeBleedingDays = (changes: Record<string, unknown[]>): void => {
  const [[listener]] = mockAddListener.mock.calls
  listener(undefined, changes)
}

const changeTemperatureDays = (changes: Record<string, unknown[]>): void => {
  const [[listener]] = mockTempAddListener.mock.calls
  listener(undefined, changes)
}

describe('setupReminders', () => {
  let teardown: () => void

  beforeEach(() => {
    jest.clearAllMocks()
    periodReminderObservable.set({ enabled: true })
    teardown = setupReminders()
  })

  afterEach(() => {
    teardown()
  })

  it.each([
    {
      input: 'period reminder',
      change: () => periodReminderObservable.set({ enabled: false }),
    },
    {
      input: 'advance notice days',
      change: () => advanceNoticeDaysObservable.set(4),
    },
  ])(
    'triggers a period reminder update when $input changes',
    async ({ change }) => {
      // Act
      change()
      await flushPromises()

      // Assert
      expect(notifee.cancelNotification).toHaveBeenCalledWith('period')
    }
  )

  it('triggers a period reminder update when bleeding days change', async () => {
    // Act
    changeBleedingDays({ insertions: [1], modifications: [], deletions: [] })
    await flushPromises()

    // Assert
    expect(notifee.cancelNotification).toHaveBeenCalledWith('period')
  })

  it('ignores bleeding day events without changes', async () => {
    // Act
    changeBleedingDays({ insertions: [], modifications: [], deletions: [] })
    await flushPromises()

    // Assert
    expect(notifee.cancelNotification).not.toHaveBeenCalled()
  })

  // 早上记完体温，设定时刻就不该再被催「该记录你的晨起体温了」：
  // 只在启动排一次的话，记完这一响还立在那儿
  it('triggers a temperature reminder update when temperature days change', async () => {
    // Act
    changeTemperatureDays({ insertions: [1], modifications: [], deletions: [] })
    await flushPromises()

    // Assert
    expect(notifee.cancelNotification).toHaveBeenCalledWith('temperature')
  })

  it('ignores temperature day events without changes', async () => {
    // Act
    changeTemperatureDays({ insertions: [], modifications: [], deletions: [] })
    await flushPromises()

    // Assert
    expect(notifee.cancelNotification).not.toHaveBeenCalled()
  })

  it('triggers a temperature reminder update when it changes', async () => {
    // Act
    tempReminderObservable.set({ enabled: false })
    await flushPromises()

    // Assert
    expect(notifee.cancelNotification).toHaveBeenCalledWith('temperature')
  })

  // 只保留中文包后语言不会再切换，languageChanged 监听已删除；
  // 改为直接验证「手动刷新」这条路（重启 App、改完数据后的重排都走它）
  it('refreshes both reminders when refreshReminders is called', async () => {
    // Act
    refreshReminders()
    await flushPromises()

    // Assert
    expect(notifee.cancelNotification).toHaveBeenCalledWith('period')
    expect(notifee.cancelNotification).toHaveBeenCalledWith('temperature')
  })

  it('stops listening after teardown', async () => {
    // Act
    teardown()
    periodReminderObservable.set({ enabled: false })
    tempReminderObservable.set({ enabled: false })
    await flushPromises()

    // Assert
    expect(mockRemoveListener).toHaveBeenCalledTimes(1)
    expect(mockTempRemoveListener).toHaveBeenCalledTimes(1)
    expect(notifee.cancelNotification).not.toHaveBeenCalled()
  })
})

describe('refreshReminders', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('updates both reminders with their current settings', async () => {
    // Arrange
    periodReminderObservable.set({ enabled: true })
    tempReminderObservable.set({ enabled: false })

    // Act
    refreshReminders()
    await flushPromises()

    // Assert
    expect(notifee.cancelNotification).toHaveBeenCalledWith('period')
    expect(notifee.cancelNotification).toHaveBeenCalledWith('temperature')
  })

  it('only cancels reminders whose settings are not loaded yet', async () => {
    // Arrange
    const consoleError = jest.spyOn(console, 'error').mockImplementation()
    periodReminderObservable.set(undefined)
    tempReminderObservable.set(undefined)

    // Act
    refreshReminders()
    await flushPromises()

    // Assert
    expect(consoleError).not.toHaveBeenCalled()
    expect(notifee.cancelNotification).toHaveBeenCalledWith('period')
    expect(notifee.cancelNotification).toHaveBeenCalledWith('temperature')
    expect(notifee.createTriggerNotification).not.toHaveBeenCalled()

    consoleError.mockRestore()
  })
})
