import type { ReminderId } from '../../notifications/types'

// 经期提醒固定占三个通知槽位，「第几个窗口该排到哪个 id」由 index 决定。
// 排程（notifications/period.ts）和设置页（settings/reminders/period-reminder.js）
// 必须用同一份名单：以前设置页把上限写死成 3，名单一改，
// 界面上的「下次提醒」和实际排进去的通知就会各说一套。
export const PERIOD_REMINDER_IDS: ReminderId[] = [
  'period',
  'period2',
  'period3',
]
