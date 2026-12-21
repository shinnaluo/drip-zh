import React from 'react'
import { Linking, StyleSheet } from 'react-native'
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
import { getDialogs, resetDialogs } from '../components/common/dialog'
import { Spacing, Typography } from '../styles'

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  getAllKeys: jest.fn(),
}))

jest.mock('@ptomasroos/react-native-multi-slider', () => 'MultiSlider')

// 设置页要算「下次提醒排到哪天」，预测来自 db（这里没有 realm 原生绑定）
const mockGetPredictedMenses = jest.fn()
jest.mock('@/lib/cycle', () => () => ({
  getPredictedMenses: mockGetPredictedMenses,
}))

// 体温提醒那块要问「今天记过体温没有」，这里没有 realm 原生绑定，按空库兜底
jest.mock('../db', () => new Proxy({}, { get: () => jest.fn() }))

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

const dialogCalls = () =>
  getDialogs().filter(({ title }) => title === DIALOG_TITLE)

describe('Reminders', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetDialogs()
    periodPredictionObservable.set(true)
    temperatureTrackingCategoryObservable.set(true)
    periodReminderObservable.set({ enabled: false })
    tempReminderObservable.set({ enabled: false })
    withAuthorization(AuthorizationStatus.DENIED)
    mockGetPredictedMenses.mockReturnValue([])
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

  it('shows the standing hint instead of a dialog when notifications are not allowed', async () => {
    // Arrange
    tempReminderObservable.set({ enabled: true, time: '08:00' })

    // Act
    await renderReminders()

    // Assert 同一件事只说一遍：一条常驻提示，不再弹框
    expect(dialogCalls()).toHaveLength(0)
    expect(screen.getByText(/系统通知权限没有开启/)).toBeTruthy()
  })

  it('keeps the standing hint inside the same margins as the cards', async () => {
    // Arrange
    tempReminderObservable.set({ enabled: true, time: '08:00' })

    // Act
    await renderReminders()

    // Assert 下面的卡片都左右内缩 16，这条提示条以前顶到屏幕两边，圆角被切掉
    const hint = screen.getByText(/系统通知权限没有开启/)
    const style = StyleSheet.flatten(hint.props.style)
    expect(style.marginHorizontal).toBe(Spacing.base)
    // 和其它页面的说明小字共用一套字号行高
    expect(style.fontSize).toBe(Typography.hint.fontSize)
    expect(style.lineHeight).toBe(Typography.hint.lineHeight)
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

  it('shows the date the reminder is actually scheduled for', async () => {
    // Arrange
    withAuthorization(AuthorizationStatus.AUTHORIZED)
    periodReminderObservable.set({ enabled: true })
    mockGetPredictedMenses.mockReturnValue([['2099-01-10']])

    // Act
    await renderReminders()

    // Assert 开关开着就要能看到「排到了哪天」，不能只有一句「提前 N 天」
    expect(screen.getByText(/下次提醒：/)).toBeTruthy()
  })

  it('says so when every window of this cycle has already passed', async () => {
    // Arrange
    withAuthorization(AuthorizationStatus.AUTHORIZED)
    periodReminderObservable.set({ enabled: true })
    // 预计经期在过去 → 排程会跳过，用户不能以为提醒还在
    mockGetPredictedMenses.mockReturnValue([['2000-01-01']])

    // Act
    await renderReminders()

    // Assert
    expect(screen.getByText(/提醒时间已经过去/)).toBeTruthy()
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

  it('opens the device settings when the standing hint is tapped', async () => {
    // Arrange
    const openSettings = jest
      .spyOn(Linking, 'openSettings')
      .mockResolvedValue(undefined)
    periodReminderObservable.set({ enabled: true })
    await renderReminders()

    // Act
    fireEvent.press(screen.getByText(/系统通知权限没有开启/))

    // Assert
    expect(openSettings).toHaveBeenCalledTimes(1)
  })

  it('shows the standing hint as soon as a reminder is switched on in place', async () => {
    // Arrange 进页面时两条提醒都是关的，所以没有提示
    await renderReminders()
    expect(screen.queryByText(/系统通知权限没有开启/)).toBeNull()

    // Act 在本页把开关打开（子组件改的 observable，父组件不会自己重渲染）
    act(() => periodReminderObservable.set({ enabled: true }))

    // Assert
    expect(screen.getByText(/系统通知权限没有开启/)).toBeTruthy()
  })
})
