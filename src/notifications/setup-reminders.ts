import {
  getBleedingDaysSortedByDate,
  getTemperatureDaysSortedByDate,
} from '../db'
import nothingChanged from '../db/db-unchanged'
import {
  advanceNoticeDaysObservable,
  periodPredictionObservable,
  periodReminderObservable,
  periodReminderTimeObservable,
  pregnancyObservable,
  tempReminderObservable,
  temperatureTrackingCategoryObservable,
} from '../local-storage'

import { updateTemperatureReminder } from './temperature'
import { TemperatureReminder } from './types'
import { updatePeriodReminder } from './period'

const logError = (error: unknown): void =>
  console.error('Error updating reminder:', error)

const onPeriodInputChange = (): void => {
  updatePeriodReminder().catch(logError)
}

const onTemperatureReminderChange = (reminder: TemperatureReminder): void => {
  updateTemperatureReminder(reminder).catch(logError)
}

// 关掉体温记录时同步撤掉每日提醒，重新开启后按原时间恢复
const onTemperatureTrackingChange = (): void => {
  updateTemperatureReminder(tempReminderObservable.value).catch(logError)
}

const onBleedingDaysChange = (_: unknown, changes: unknown): void => {
  // realm also fires on registration and without actual changes
  if (!nothingChanged(changes)) onPeriodInputChange()
}

// 记下今天的体温之后要立刻把今天那一响撤掉：只在启动时排一次的话，
// 早上记完仍会在设定时刻被催「该记录你的晨起体温了」
const onTemperatureDaysChange = (_: unknown, changes: unknown): void => {
  if (!nothingChanged(changes)) {
    updateTemperatureReminder(tempReminderObservable.value).catch(logError)
  }
}

export const refreshReminders = (): void => {
  onPeriodInputChange()
  onTemperatureReminderChange(tempReminderObservable.value)
}

export const setupReminders = (): (() => void) => {
  const bleedingDays = getBleedingDaysSortedByDate()
  bleedingDays.addListener(onBleedingDaysChange)
  const temperatureDays = getTemperatureDaysSortedByDate()
  temperatureDays.addListener(onTemperatureDaysChange)

  const unsubscribers: (() => void)[] = [
    periodReminderObservable(onPeriodInputChange, false),
    // 关掉「周期预测」要立刻把已排的提醒撤掉：
    // 以前只有数据变化才重排，关了预测仍会连着三个早晨收到「预计经期」
    periodPredictionObservable(onPeriodInputChange, false),
    advanceNoticeDaysObservable(onPeriodInputChange, false),
    periodReminderTimeObservable(onPeriodInputChange, false),
    // 孕期要立刻把已排的经期提醒撤掉；取消怀孕后按老周期重新排上
    pregnancyObservable(onPeriodInputChange, false),
    tempReminderObservable(onTemperatureReminderChange, false),
    temperatureTrackingCategoryObservable(onTemperatureTrackingChange, false),
  ]

  return () => {
    // 后台重新上锁时会先关 Realm，这里可能拿到已失效的 Results
    try {
      bleedingDays.removeListener(onBleedingDaysChange)
    } catch {
      // 连接已经关了，监听也随之失效，忽略即可
    }
    try {
      temperatureDays.removeListener(onTemperatureDaysChange)
    } catch {
      // 同上
    }
    unsubscribers.forEach((unsubscribe) => unsubscribe())
  }
}
