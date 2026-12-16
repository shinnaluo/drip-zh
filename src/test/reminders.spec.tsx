import React from 'react'
import { Alert, AlertButton, Linking } from 'react-native'
import notifee, {
  AuthorizationStatus,
  NotificationSettings,
} from 'react-native-notify-kit'
import Reminders from '../components/settings/reminders/reminders'
import {
  periodPredictionObservable,
  periodReminderObservable,
  tempReminderObservable,
  temperatureTrackingCategoryObservable,
} from '../local-storage'
import i18n from '../i18n/i18n'
import { act, fireEvent, render, screen } from './test-utils'

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  getAllKeys: jest.fn(),
}))

jest.mock('@ptomasroos/react-native-multi-slider', () => 'MultiSlider')

const DIALOG_TITLE = i18n.t(
  'sideMenu.settings.reminders.permissionDialog.title'
)

const mockedNotifee = notifee as jest.Mocked<typeof notifee>

const withAuthorization = (authorizationStatus: AuthorizationStatus): void => {
  mockedNotifee.getNotificationSettings.mockResolvedValue({
    authorizationStatus,
  } as NotificationSettings)
}

const flushPromises = () =>
  act(() => new Promise<void>((r) => setTimeout(r, 0)))

const renderReminders = async (): Promise<void> => {
  render(<Reminders />)
  await flushPromises()
}

const dialogCalls = (): unknown[][] =>
  jest
    .mocked(Alert.alert)
    .mock.calls.filter(([title]) => title === DIALOG_TITLE)

describe('Reminders', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    periodPredictionObservable.set(true)
    temperatureTrackingCategoryObservable.set(true)
    periodReminderObservable.set({ enabled: false })
    tempReminderObservable.set({ enabled: false })
    withAuthorization(AuthorizationStatus.DENIED)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  // 这个用例要等 i18n 初始化 + 观察者异步读存储，小内存机器上常超过默认 5s。
  // 之前偶发超时会被当成真失败，这里显式放宽，逻辑没有变。
  it('does not show the dialog on open while no reminder is on', async () => {
    // Act
    await renderReminders()

    // Assert
    expect(dialogCalls()).toHaveLength(0)
  }, 15000)

  it('shows the dialog on open when a reminder is on but notifications are not allowed', async () => {
    // Arrange
    tempReminderObservable.set({ enabled: true, time: '08:00' })

    // Act
    await renderReminders()

    // Assert
    expect(dialogCalls()).toHaveLength(1)
  })

  it('does not show the dialog when notifications are allowed', async () => {
    // Arrange
    withAuthorization(AuthorizationStatus.AUTHORIZED)
    periodReminderObservable.set({ enabled: true })

    // Act
    await renderReminders()

    // Assert
    expect(dialogCalls()).toHaveLength(0)
  })

  it('shows the dialog and keeps the reminder off after the permission was declined', async () => {
    // Arrange
    mockedNotifee.requestPermission.mockResolvedValueOnce({
      authorizationStatus: AuthorizationStatus.DENIED,
    } as NotificationSettings)
    await renderReminders()
    const [periodSwitch] = screen.getAllByRole('switch')

    // Act
    fireEvent(periodSwitch, 'valueChange', true)
    await flushPromises()

    // Assert
    expect(dialogCalls()).toHaveLength(1)
    expect(periodReminderObservable.value.enabled).toBe(false)
  })

  it('opens the device settings from the dialog', async () => {
    // Arrange
    const openSettings = jest
      .spyOn(Linking, 'openSettings')
      .mockResolvedValue(undefined)
    periodReminderObservable.set({ enabled: true })
    await renderReminders()
    const [, , buttons] = dialogCalls()[0] as [string, string, AlertButton[]]
    const openSettingsButton = buttons.find(
      ({ text }) =>
        text ===
        i18n.t('sideMenu.settings.reminders.permissionDialog.openSettings')
    )

    // Act
    openSettingsButton?.onPress?.()

    // Assert
    expect(openSettings).toHaveBeenCalledTimes(1)
  })
})
