export type NavigationActions = {
  setDate: (date: string) => void
  // 走 App 的返回栈，从通知进来也能按返回回到原页面
  navigate: (page: string) => void
}

export type TemperatureReminder =
  | { enabled: true; time: string }
  | { enabled: false; time?: string }

export type PeriodReminder = {
  enabled: boolean
}

export type ReminderId = 'period' | 'period2' | 'period3' | 'temperature'

// 通知灯/图标底色。notifee 需要一个普通颜色字符串（不接受 PlatformColor），
// 取 values/app_red 的深一档，#E4567E
export const NOTIFICATION_LIGHT_COLOR = '#E4567E'
