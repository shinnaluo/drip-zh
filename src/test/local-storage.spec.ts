import AsyncStorage from '@react-native-async-storage/async-storage'

import { ADVANCE_PERIOD_NOTICE_DAYS_INIT_VALUE } from '../config'
import {
  advanceNoticeDaysObservable,
  fertilityTrackingObservable,
  initializeSettings,
  trackingModeObservable,
  FirstDayOfWeek,
  firstDayOfWeekObservable,
  painTrackingCategoryObservable,
  periodReminderObservable,
  saveAdvanceNoticeDays,
  saveFirstDayOfWeek,
  savePeriodPrediction,
  saveTrackingCategory,
  tempReminderObservable,
  toAdvanceNoticeDays,
  toReminderTime,
  DEFAULT_REMINDER_TIME,
  toFirstDayOfWeek,
} from '../local-storage'

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}))

const mockedSetItem = jest.mocked(AsyncStorage.setItem)

describe('initializeSettings', () => {
  it('等所有设置读回来之后再返回（首屏不会先按默认值画一遍）', async () => {
    jest
      .mocked(AsyncStorage.getItem)
      .mockImplementation((key: string) =>
        Promise.resolve(
          key === 'trackingMode'
            ? JSON.stringify('conceive')
            : key === 'fertilityTracking'
            ? JSON.stringify(true)
            : null
        )
      )

    trackingModeObservable.set('track')
    fertilityTrackingObservable.set(false)

    await initializeSettings()

    expect(trackingModeObservable.value).toBe('conceive')
    expect(fertilityTrackingObservable.value).toBe(true)
  })
})

describe('local-storage', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('saveTrackingCategory', () => {
    it('persists the category and updates its observable', async () => {
      // Arrange
      const isTracking = false

      // Act
      await saveTrackingCategory('pain', isTracking)

      // Assert
      expect(mockedSetItem).toHaveBeenCalledWith('pain', 'false')
      expect(painTrackingCategoryObservable.value).toBe(false)
    })

    it('disables and persists the temperature reminder when temperature tracking is turned off', async () => {
      // Arrange
      tempReminderObservable.set({ enabled: true, time: '07:00' })

      // Act
      await saveTrackingCategory('temperature', false)

      // Assert
      expect(mockedSetItem).toHaveBeenCalledWith(
        'tempReminder',
        JSON.stringify({ enabled: false })
      )
      expect(tempReminderObservable.value).toEqual({ enabled: false })
    })

    it('keeps the temperature reminder when temperature tracking is turned on', async () => {
      // Arrange
      tempReminderObservable.set({ enabled: true, time: '07:00' })

      // Act
      await saveTrackingCategory('temperature', true)

      // Assert
      expect(mockedSetItem).not.toHaveBeenCalledWith(
        'tempReminder',
        expect.anything()
      )
      expect(tempReminderObservable.value).toEqual({
        enabled: true,
        time: '07:00',
      })
    })
  })

  describe('savePeriodPrediction', () => {
    it('disables and persists the period reminder when prediction is turned off', async () => {
      // Arrange
      periodReminderObservable.set({ enabled: true })

      // Act
      await savePeriodPrediction(false)

      // Assert
      expect(mockedSetItem).toHaveBeenCalledWith(
        'periodReminder',
        JSON.stringify({ enabled: false })
      )
      expect(periodReminderObservable.value).toEqual({ enabled: false })
    })
  })

  describe('toReminderTime', () => {
    it('keeps a valid HH:MM time and pads the hour', async () => {
      expect(toReminderTime('7:30')).toBe('07:30')
      expect(toReminderTime('23:59')).toBe('23:59')
    })

    it('falls back to the default when the stored value is unusable', async () => {
      expect(toReminderTime(undefined)).toBe(DEFAULT_REMINDER_TIME)
      expect(toReminderTime('25:00')).toBe(DEFAULT_REMINDER_TIME)
      expect(toReminderTime(7)).toBe(DEFAULT_REMINDER_TIME)
    })
  })

  describe('toAdvanceNoticeDays', () => {
    it('returns a stored number unchanged', () => {
      // Arrange
      const storedValue = 3

      // Act
      const days = toAdvanceNoticeDays(storedValue)

      // Assert
      expect(days).toBe(3)
    })

    it('unwraps a legacy slider array', () => {
      // Arrange
      const storedValue = [5]

      // Act
      const days = toAdvanceNoticeDays(storedValue)

      // Assert
      expect(days).toBe(5)
    })

    it.each([[[]], ['5'], [null], [{ days: 5 }]])(
      'falls back to the default for invalid value %p',
      (storedValue) => {
        // Act
        const days = toAdvanceNoticeDays(storedValue)

        // Assert
        expect(days).toBe(ADVANCE_PERIOD_NOTICE_DAYS_INIT_VALUE)
      }
    )
  })

  describe('saveAdvanceNoticeDays', () => {
    it('persists the days as a number and updates the observable', async () => {
      // Arrange
      const days = 4

      // Act
      await saveAdvanceNoticeDays(days)

      // Assert
      expect(mockedSetItem).toHaveBeenCalledWith('advanceNoticeDays', '4')
      expect(advanceNoticeDaysObservable.value).toBe(4)
    })
  })

  describe('toFirstDayOfWeek', () => {
    it('returns Sunday for a stored Sunday', () => {
      // Arrange
      const stored = 0

      // Act
      const result = toFirstDayOfWeek(stored)

      // Assert
      expect(result).toBe(FirstDayOfWeek.Sunday)
    })

    it('returns Saturday for a stored Saturday', () => {
      // Arrange
      const stored = 6

      // Act
      const result = toFirstDayOfWeek(stored)

      // Assert
      expect(result).toBe(FirstDayOfWeek.Saturday)
    })

    it('falls back to Monday for an unknown value', () => {
      // Arrange
      const stored = 'invalid'

      // Act
      const result = toFirstDayOfWeek(stored)

      // Assert
      expect(result).toBe(FirstDayOfWeek.Monday)
    })
  })

  describe('saveFirstDayOfWeek', () => {
    it('persists the day and updates the observable', async () => {
      // Arrange
      const day = FirstDayOfWeek.Sunday

      // Act
      await saveFirstDayOfWeek(day)

      // Assert
      expect(mockedSetItem).toHaveBeenCalledWith('firstDayOfWeek', '0')
      expect(firstDayOfWeekObservable.value).toBe(FirstDayOfWeek.Sunday)
    })
  })
})
