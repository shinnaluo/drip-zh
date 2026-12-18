import moment from 'moment'

const TIME_PATTERN = /^(\d{1,2}):(\d{2})$/

// 经期提醒到底排在哪几天，排程（notifications/period.ts）和设置页
// （settings/reminders/period-reminder.js）必须算同一份答案。
// 以前设置页只说「提前 N 天提醒」，而排程会把时间已过的窗口直接跳过，
// 于是开关是开的、文案也在承诺，实际一条通知都没排上，用户无从发现。
/**
 * @param {object} [options]
 * @param {string[][]} [options.predictions] 每个窗口的日期数组，只要第一个日期
 * @param {number} [options.advanceNoticeDays]
 * @param {string} [options.reminderTime] HH:MM
 * @param {number} [options.now]
 * @param {number} [options.maxReminders]
 * @returns {{ index: number, timestamp: number, dateString: string }[]}
 */
export function buildPeriodReminderPlan({
  predictions = [],
  advanceNoticeDays = 0,
  reminderTime = '06:00',
  now = Date.now(),
  maxReminders = Infinity,
} = {}) {
  const match = TIME_PATTERN.exec(String(reminderTime).trim())
  if (!match) return []

  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return []

  const days = Number(advanceNoticeDays) || 0
  const plans = []

  predictions.forEach((prediction, index) => {
    if (plans.length >= maxReminders) return
    if (!prediction || !prediction.length) return

    const start = moment(String(prediction[0]), 'YYYY-MM-DD')
    if (!start.isValid()) return

    const at = start
      .subtract(days, 'days')
      .hours(hour)
      .minutes(minute)
      .seconds(0)
      .milliseconds(0)

    if (!at.isAfter(now)) return

    plans.push({
      index,
      timestamp: at.valueOf(),
      dateString: at.format('YYYY-MM-DD'),
    })
  })

  return plans
}
