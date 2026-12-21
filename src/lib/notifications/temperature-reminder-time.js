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
 * @param {{recordedToday?: boolean}} [options] recordedToday：今天已经记过体温，
 *   今天这一响就不必再催了（排到明天）
 * @returns {{ timestamp: number, hour: number, minute: number, isTomorrow: boolean, dateString: string } | null}
 */
export function getNextTemperatureReminder(
  time,
  now = Date.now(),
  { recordedToday = false } = {}
) {
  const match = TIME_PATTERN.exec(String(time ?? '').trim())
  if (!match) return null

  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return null

  const at = moment(now).hours(hour).minutes(minute).seconds(0).milliseconds(0)
  // 今天这个点已经过去（或正好是这一刻）：下一次就是明天同一时刻，
  // 排在「现在」会立刻响一声，不是用户设的那个点
  // 今天这个点还没到，但今天的体温已经记下了：再催一次「该记体温了」
  // 毫无意义，直接排到明天
  const isTomorrow = !at.isAfter(now) || recordedToday
  if (isTomorrow) at.add(1, 'day')

  return {
    timestamp: at.valueOf(),
    hour,
    minute,
    isTomorrow,
    dateString: at.format('YYYY-MM-DD'),
  }
}

/**
 * 今天是否已经记过体温。
 *
 * 提醒是「每天同一个时刻」，但记过之后再响一次「该记录你的晨起体温了」
 * 只会让人以为没存上。排程和设置页都用这一份判断，说法不会分叉。
 *
 * @param {{date: string}[]} days 体温记录（倒序或乱序都行）
 * @param {string} todayString YYYY-MM-DD
 */
export function recordedTemperatureToday(days = [], todayString) {
  if (!todayString || typeof days.find !== 'function') return false
  return !!days.find((day) => day && day.date === todayString)
}
