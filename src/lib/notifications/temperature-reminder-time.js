import moment from 'moment'

const TIME_PATTERN = /^(\d{1,2}):(\d{2})$/

/**
 * 体温提醒是「每天同一个时刻」，下次到底落在今天还是明天，
 * 由排程（notifications/temperature.ts）和设置页（temperature-reminder.js）
 * 各算一遍的话迟早会说出两个时间：过了提醒时刻，排程排到明天，
 * 界面却还在说「每天 06:30」。
 * 这里只算一次，两边共用。
 *
 * @param {string} time HH:MM
 * @param {number} [now] 毫秒时间戳，默认当前时刻
 * @returns {{ timestamp: number, hour: number, minute: number, isTomorrow: boolean, dateString: string } | null}
 */
export function getNextTemperatureReminder(time, now = Date.now()) {
  const match = TIME_PATTERN.exec(String(time ?? '').trim())
  if (!match) return null

  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return null

  const at = moment(now).hours(hour).minutes(minute).seconds(0).milliseconds(0)
  // 今天这个点已经过去（或正好是这一刻）：下一次就是明天同一时刻，
  // 排在「现在」会立刻响一声，不是用户设的那个点
  const isTomorrow = !at.isAfter(now)
  if (isTomorrow) at.add(1, 'day')

  return {
    timestamp: at.valueOf(),
    hour,
    minute,
    isTomorrow,
    dateString: at.format('YYYY-MM-DD'),
  }
}
