import { AndroidImportance } from 'react-native-notify-kit'
import { LocalDate } from '@js-joda/core'
import i18n from '../i18n/i18n'
import {
  advanceNoticeDaysObservable,
  periodPredictionObservable,
  periodReminderObservable,
  periodReminderTimeObservable,
  pregnancyObservable,
  toReminderTime,
} from '../local-storage'
import cycleModule from '../lib/cycle'
import { buildPeriodReminderPlan } from '../lib/notifications/period-reminder-plan'
import {
  cancelReminder,
  ReminderContent,
  scheduleReminder,
} from './notifications'
import { ReminderId } from './types'
import { formatDateForShortText } from '../components/helpers/format-date'

// 通知正文和首页一样给具体日期。
// 以前是「{{advanceNoticeDays}} 至 {{daysToEndOfPrediction}} 天后」，
// 窗口拉满时跨度 21 天，和首页的「X 月 X 日前后」说的不是一件事
const getContent = (prediction: string[]): ReminderContent => ({
  title: i18n.t('sideMenu.settings.reminders.periodReminder.title'),
  body: i18n.t('sideMenu.settings.reminders.periodReminder.notification', {
    start: formatDateForShortText(LocalDate.parse(prediction[0])),
    end: formatDateForShortText(
      LocalDate.parse(prediction[prediction.length - 1])
    ),
  }),
  channelName: i18n.t('notifications.period.channelName'),
  importance: AndroidImportance.DEFAULT,
})

// 孕期不排经期提醒：首页、日历、统计在怀孕模式里都把月经信息收起来了，
// 唯独通知还在按旧周期算「预计经期」，等于一天说一套
const isReminderEnabled = (): boolean =>
  periodPredictionObservable.value &&
  periodReminderObservable.value?.enabled &&
  !pregnancyObservable.value?.enabled

const PERIOD_REMINDER_IDS: ReminderId[] = ['period', 'period2', 'period3']

export const updatePeriodReminder = async (): Promise<void> => {
  await Promise.all(PERIOD_REMINDER_IDS.map((id) => cancelReminder(id)))
  if (!isReminderEnabled()) return

  const predictions: string[][] = cycleModule().getPredictedMenses()
  if (!predictions.length) return

  const advanceNoticeDays: number = advanceNoticeDaysObservable.value
  // 提醒时间可在设置里改（默认 06:00，精确到分钟）
  const reminderTime: string = toReminderTime(
    periodReminderTimeObservable.value
  )

  // 排哪些窗口、排在几点，统一交给纯函数算；
  // 设置页用的是同一个函数，界面上的「下次提醒」不会和这里排的对不上
  const plan = buildPeriodReminderPlan({
    predictions,
    advanceNoticeDays,
    reminderTime,
    maxReminders: PERIOD_REMINDER_IDS.length,
  })

  for (const item of plan) {
    await scheduleReminder(
      PERIOD_REMINDER_IDS[item.index],
      getContent(predictions[item.index]),
      item.timestamp
    )
  }
}
