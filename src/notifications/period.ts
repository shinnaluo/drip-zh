import { AndroidImportance } from 'react-native-notify-kit'
import { LocalDate } from '@js-joda/core'
import moment from 'moment'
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
  const [reminderHour, reminderMinute] = reminderTime
    .split(':')
    .map((part) => Number(part))

  // 一次把未来 3 个周期都排上：以前只排下一个窗口，
  // 触发后如果一直没打开 App，就再也不会提醒了
  for (let i = 0; i < predictions.length; i++) {
    const prediction = predictions[i]
    if (!prediction || !prediction.length) continue

    const reminderDate = moment(prediction[0], 'YYYY-MM-DD')
      .subtract(advanceNoticeDays, 'days')
      .hours(reminderHour)
      .minutes(reminderMinute)
      .seconds(0)
    if (!reminderDate.isAfter()) continue

    await scheduleReminder(
      PERIOD_REMINDER_IDS[i],
      getContent(prediction),
      reminderDate.valueOf()
    )
  }
}
