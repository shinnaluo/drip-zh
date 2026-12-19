import { AndroidImportance, RepeatFrequency } from 'react-native-notify-kit'
import i18n from '../i18n/i18n'
import {
  cancelReminder,
  ReminderContent,
  scheduleReminder,
} from './notifications'
import { TemperatureReminder } from './types'
import { temperatureTrackingCategoryObservable } from '../local-storage'
import { getNextTemperatureReminder } from '../lib/notifications/temperature-reminder-time'

const getContent = (): ReminderContent => ({
  title: i18n.t('sideMenu.settings.reminders.temperatureReminder.title'),
  body: i18n.t('sideMenu.settings.reminders.temperatureReminder.notification'),
  channelName: i18n.t('notifications.temperature.channelName'),
  importance: AndroidImportance.HIGH,
})

export const updateTemperatureReminder = async (
  reminder: TemperatureReminder | undefined
): Promise<void> => {
  await cancelReminder('temperature')
  if (!reminder?.enabled) return
  // 「记录项目」里关掉体温后就不该再每天催测体温了：
  // 以前只认提醒开关，关掉体温记录仍会天天收到「该记录你的晨起体温了」
  if (!temperatureTrackingCategoryObservable.value) return

  // 下次的时刻由纯函数算，设置页拿同一个函数显示「今天/明天」，
  // 过了点之后两边的说法不会分叉
  const next = getNextTemperatureReminder(reminder.time)
  if (!next) return

  await scheduleReminder(
    'temperature',
    getContent(),
    next.timestamp,
    RepeatFrequency.DAILY
  )
}
