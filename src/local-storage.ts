import AsyncStorage from '@react-native-async-storage/async-storage'
// @ts-expect-error
import Observable from 'obv'
import {
  ADVANCE_PERIOD_NOTICE_DAYS_INIT_VALUE,
  TEMP_SCALE_MAX,
  TEMP_SCALE_MIN,
  TEMP_SCALE_UNITS,
} from './config'
import { PeriodReminder, TemperatureReminder } from './notifications/types'
import {
  DEFAULT_PERIOD_LENGTH as PERIOD_LENGTH_DEFAULT,
  toPeriodLength,
} from './lib/period-fill'

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function toPeriodEnd(value: unknown): string | null {
  return typeof value === 'string' && ISO_DATE_PATTERN.test(value)
    ? value
    : null
}

// 必须在第一次 setObvWithInitValue 之前初始化（模块顶层的 const 有 TDZ）
const initializers: Initializer[] = []

type Scale = { min: number; max: number }

export type TrackingCategory =
  | 'temperature'
  | 'mucus'
  | 'cervix'
  | 'sex'
  | 'desire'
  | 'pain'
  | 'mood'
  | 'note'
  | 'lh'
  | 'disturbance'

export const scaleObservable = Observable()
setObvWithInitValue('tempScale', scaleObservable, {
  min: TEMP_SCALE_MIN,
  max: TEMP_SCALE_MAX,
})

export const unitObservable = Observable()
unitObservable.set(TEMP_SCALE_UNITS)
scaleObservable((scale: Scale) => {
  const scaleRange = scale.max - scale.min
  if (scaleRange <= 1.5) {
    unitObservable.set(0.1)
  } else {
    unitObservable.set(0.5)
  }
})

export async function saveTempScale(scale: Scale): Promise<void> {
  await AsyncStorage.setItem('tempScale', JSON.stringify(scale))
  scaleObservable.set(scale)
}

export const tempReminderObservable = Observable()
setObvWithInitValue('tempReminder', tempReminderObservable, {
  enabled: false,
})

export async function saveTempReminder(
  reminder: TemperatureReminder
): Promise<void> {
  await AsyncStorage.setItem('tempReminder', JSON.stringify(reminder))
  tempReminderObservable.set(reminder)
}

export const periodReminderObservable = Observable()
setObvWithInitValue('periodReminder', periodReminderObservable, {
  enabled: false,
})

export async function savePeriodReminder(
  reminder: PeriodReminder
): Promise<void> {
  await AsyncStorage.setItem('periodReminder', JSON.stringify(reminder))
  periodReminderObservable.set(reminder)
}

export const DEFAULT_REMINDER_TIME = '06:00'

const REMINDER_TIME_PATTERN = /^([01]?\d|2[0-3]):([0-5]\d)$/

// 提醒时间统一存 'HH:MM'，和体温提醒一致（以前只存整点，7:30 提醒做不到）
export function toReminderTime(value: unknown): string {
  if (typeof value === 'string' && REMINDER_TIME_PATTERN.test(value)) {
    const [hour, minute] = value.split(':')
    return `${hour.padStart(2, '0')}:${minute}`
  }
  return DEFAULT_REMINDER_TIME
}

// 1.2611.47 只存了整点（periodReminderHour），升级后一次性迁移成 HH:MM，
// 否则用户改过的时间会被悄悄打回 06:00
async function migrateReminderHour(): Promise<void> {
  try {
    const existing = await AsyncStorage.getItem('periodReminderTime')
    if (existing !== null) return
    const storedHour = await AsyncStorage.getItem('periodReminderHour')
    if (storedHour === null) return
    const hour = Number(JSON.parse(storedHour))
    const time = toReminderTime(`${Number.isFinite(hour) ? hour : 6}:00`)
    await AsyncStorage.setItem('periodReminderTime', JSON.stringify(time))
  } catch {
    // 迁移失败就走默认值，不阻塞启动
  }
}

export const periodReminderTimeObservable = Observable()
// 先给一个同步可用的默认值：初始化是异步的，
// 期间读 .value 会拿到 undefined，`${time}.split(':')` 直接把页面打崩
periodReminderTimeObservable.set(DEFAULT_REMINDER_TIME)
;(async () => {
  await migrateReminderHour()
  await setObvWithInitValue(
    'periodReminderTime',
    periodReminderTimeObservable,
    DEFAULT_REMINDER_TIME,
    toReminderTime
  )
})().catch(() => {
  // 读存储失败就留在默认值上，不阻塞启动
})

export async function savePeriodReminderTime(time: string): Promise<void> {
  const safeTime = toReminderTime(time)
  await AsyncStorage.setItem('periodReminderTime', JSON.stringify(safeTime))
  periodReminderTimeObservable.set(safeTime)
}

export const periodPredictionObservable = Observable()
setObvWithInitValue('periodPrediction', periodPredictionObservable, true)

export async function savePeriodPrediction(
  periodPrediction: boolean
): Promise<void> {
  await AsyncStorage.setItem(
    'periodPrediction',
    JSON.stringify(periodPrediction)
  )
  periodPredictionObservable.set(periodPrediction)

  if (!periodPrediction) {
    await savePeriodReminder({ enabled: false })
  }
}

// 备份保留份数：3 份太紧，恢复/导入/清空前都会各存一份，
// 一次误操作就可能把有价值的老备份挤掉
export const BACKUP_LIMIT_OPTIONS = [3, 5, 10]
export const backupLimitObservable = Observable()
setObvWithInitValue('backupLimit', backupLimitObservable, 3)

export async function saveBackupLimit(limit: number): Promise<void> {
  await AsyncStorage.setItem('backupLimit', JSON.stringify(limit))
  backupLimitObservable.set(limit)
}

// 默认经期天数：标了「开始来月经」之后，后面这几天一并算经期，
// 日历上今天之后的那几天画成「预计经期」，随时可以提前结束
export const periodLengthObservable = Observable()
// 和重新上锁一样先给同步默认值：日历/首页可能在异步初始化之前就读 .value
periodLengthObservable.set(PERIOD_LENGTH_DEFAULT)
setObvWithInitValue(
  'periodLength',
  periodLengthObservable,
  PERIOD_LENGTH_DEFAULT,
  toPeriodLength
)

export async function savePeriodLength(days: number): Promise<void> {
  const value = toPeriodLength(days)
  await AsyncStorage.setItem('periodLength', JSON.stringify(value))
  periodLengthObservable.set(value)
}

// 最近一次经期用户自己点了「到这天结束」：只用来抑制日历上的预计经期，
// 不参与周期长度/预测口径。记的是 ISO 日期，新周期开始时会清掉
export const periodEndObservable = Observable()
periodEndObservable.set(null)
setObvWithInitValue<string | null>(
  'periodEnd',
  periodEndObservable,
  null,
  toPeriodEnd
)

export async function savePeriodEnd(date: string | null): Promise<void> {
  const value = toPeriodEnd(date)
  await AsyncStorage.setItem('periodEnd', JSON.stringify(value))
  periodEndObservable.set(value)
}

export const advanceNoticeDaysObservable = Observable()
setObvWithInitValue(
  'advanceNoticeDays',
  advanceNoticeDaysObservable,
  ADVANCE_PERIOD_NOTICE_DAYS_INIT_VALUE,
  toAdvanceNoticeDays
)

export function toAdvanceNoticeDays(value: unknown): number {
  const days = Array.isArray(value) ? value[0] : value
  return typeof days === 'number' ? days : ADVANCE_PERIOD_NOTICE_DAYS_INIT_VALUE
}

export async function saveAdvanceNoticeDays(days: number): Promise<void> {
  await AsyncStorage.setItem('advanceNoticeDays', JSON.stringify(days))
  advanceNoticeDaysObservable.set(days)
}

export const useCervixAsSecondarySymptomObservable = Observable()
setObvWithInitValue(
  'useCervixAsSecondarySymptom',
  useCervixAsSecondarySymptomObservable,
  0
)

export async function saveUseCervixAsSecondarySymptom(
  value: number
): Promise<void> {
  await AsyncStorage.setItem(
    'useCervixAsSecondarySymptom',
    JSON.stringify(value)
  )
  useCervixAsSecondarySymptomObservable.set(value)
}

export enum FirstDayOfWeek {
  Sunday = 0,
  Monday = 1,
  Saturday = 6,
}

export const firstDayOfWeekObservable = Observable()
setObvWithInitValue(
  'firstDayOfWeek',
  firstDayOfWeekObservable,
  FirstDayOfWeek.Monday,
  toFirstDayOfWeek
)

const FIRST_DAYS_OF_WEEK: readonly FirstDayOfWeek[] = [
  FirstDayOfWeek.Saturday,
  FirstDayOfWeek.Sunday,
  FirstDayOfWeek.Monday,
]

function isFirstDayOfWeek(value: unknown): value is FirstDayOfWeek {
  return FIRST_DAYS_OF_WEEK.some((day) => day === value)
}

export function toFirstDayOfWeek(value: unknown): FirstDayOfWeek {
  return isFirstDayOfWeek(value) ? value : FirstDayOfWeek.Monday
}

export async function saveFirstDayOfWeek(day: FirstDayOfWeek): Promise<void> {
  await AsyncStorage.setItem('firstDayOfWeek', JSON.stringify(day))
  firstDayOfWeekObservable.set(day)
}

export const hasEncryptionObservable = Observable()
setObvWithInitValue('hasEncryption', hasEncryptionObservable, false)

export async function saveEncryptionFlag(isEncrypted: boolean): Promise<void> {
  await AsyncStorage.setItem('hasEncryption', JSON.stringify(isEncrypted))
  hasEncryptionObservable.set(isEncrypted)
}

// 退到后台多久重新上锁（只在设了应用密码时起作用），0 表示立即上锁。
// 以前硬编码 3 分钟：想更严的人没得选，想宽松的人每次切出去都要重输。
export const RELOCK_MINUTES_OPTIONS = [0, 1, 3, 5, 10, 30]
export const DEFAULT_RELOCK_MINUTES = 3

export function toRelockMinutes(value: unknown): number {
  const minutes = Number(value)
  return RELOCK_MINUTES_OPTIONS.includes(minutes)
    ? minutes
    : DEFAULT_RELOCK_MINUTES
}

export const relockMinutesObservable = Observable()
// 与提醒时间同样处理：先给同步默认值，避免初始化前读到 undefined
relockMinutesObservable.set(DEFAULT_RELOCK_MINUTES)
;(async () => {
  await setObvWithInitValue(
    'relockMinutes',
    relockMinutesObservable,
    DEFAULT_RELOCK_MINUTES,
    toRelockMinutes
  )
})().catch(() => {
  // 同上
})

export async function saveRelockMinutes(minutes: number): Promise<void> {
  const value = toRelockMinutes(minutes)
  await AsyncStorage.setItem('relockMinutes', JSON.stringify(value))
  relockMinutesObservable.set(value)
}

// ---------------------------------------------------------------- 界面与效果
// 界面缩放：只动「字号 + 间距」这一套（都走 scale()），圆角不跟着变。
// 范围 80%–110%，5% 一档：再大首页的周期卡会挤出屏幕。
export const UI_SCALE_MIN = 0.8
export const UI_SCALE_MAX = 1.1
export const UI_SCALE_STEP = 0.05
export const DEFAULT_UI_SCALE = 1

export function toUiScale(value: unknown): number {
  const scale = Number(value)
  if (!Number.isFinite(scale)) return DEFAULT_UI_SCALE
  const clamped = Math.min(Math.max(scale, UI_SCALE_MIN), UI_SCALE_MAX)
  // 避免 0.1+0.2 那类浮点尾巴落到样式里（1.0000000000000002）
  return Math.round(clamped * 100) / 100
}

export const uiScaleObservable = Observable()
uiScaleObservable.set(DEFAULT_UI_SCALE)
setObvWithInitValue('uiScale', uiScaleObservable, DEFAULT_UI_SCALE, toUiScale)

export async function saveUiScale(value: number): Promise<void> {
  const scale = toUiScale(value)
  await AsyncStorage.setItem('uiScale', JSON.stringify(scale))
  uiScaleObservable.set(scale)
}

// 悬浮底栏：实心（现在的样子）/ 液态玻璃（半透明 + 顶边高光）
export const BOTTOM_BAR_STYLES = ['solid', 'glass']
export const DEFAULT_BOTTOM_BAR_STYLE = 'solid'

export function toBottomBarStyle(value: unknown): string {
  return value === 'glass' ? 'glass' : DEFAULT_BOTTOM_BAR_STYLE
}

export const bottomBarStyleObservable = Observable()
bottomBarStyleObservable.set(DEFAULT_BOTTOM_BAR_STYLE)
setObvWithInitValue(
  'bottomBarStyle',
  bottomBarStyleObservable,
  DEFAULT_BOTTOM_BAR_STYLE,
  toBottomBarStyle
)

export async function saveBottomBarStyle(style: string): Promise<void> {
  const value = toBottomBarStyle(style)
  await AsyncStorage.setItem('bottomBarStyle', JSON.stringify(value))
  bottomBarStyleObservable.set(value)
}

// 横滑手势的三档：
// - crossAxis：跨轴拦截，竖向列表里起手的横滑也接管（最跟手，但会抢列表的横滑）
// - edge：只认屏幕左边缘起手（最不打扰）
// - off：整页不接管横滑
export const PAGE_SWITCH_GESTURES = ['crossAxis', 'edge', 'off']
export const DEFAULT_PAGE_SWITCH_GESTURE = 'crossAxis'

export function toPageSwitchGesture(value: unknown): string {
  return PAGE_SWITCH_GESTURES.includes(value as string)
    ? (value as string)
    : DEFAULT_PAGE_SWITCH_GESTURE
}

export const pageSwitchGestureObservable = Observable()
pageSwitchGestureObservable.set(DEFAULT_PAGE_SWITCH_GESTURE)
setObvWithInitValue(
  'pageSwitchGesture',
  pageSwitchGestureObservable,
  DEFAULT_PAGE_SWITCH_GESTURE,
  toPageSwitchGesture
)

export async function savePageSwitchGesture(mode: string): Promise<void> {
  const value = toPageSwitchGesture(mode)
  await AsyncStorage.setItem('pageSwitchGesture', JSON.stringify(value))
  pageSwitchGestureObservable.set(value)
}

// 右滑返回：开着时任意位置右滑都能返回上一页；关掉后只有「左边缘档」才认
export const swipeBackObservable = Observable()
swipeBackObservable.set(true)
setObvWithInitValue('swipeBack', swipeBackObservable, true, Boolean)

export async function saveSwipeBack(isEnabled: boolean): Promise<void> {
  const value = Boolean(isEnabled)
  await AsyncStorage.setItem('swipeBack', JSON.stringify(value))
  swipeBackObservable.set(value)
}

// 顶栏 / 底栏表面模糊：Android 12+ 走原生 RenderEffect，老系统自动退成半透明
export const blurSurfaceObservable = Observable()
blurSurfaceObservable.set(false)
setObvWithInitValue('blurSurface', blurSurfaceObservable, false, Boolean)

export async function saveBlurSurface(isEnabled: boolean): Promise<void> {
  const value = Boolean(isEnabled)
  await AsyncStorage.setItem('blurSurface', JSON.stringify(value))
  blurSurfaceObservable.set(value)
}

export async function getLicenseFlag(): Promise<string | null> {
  return AsyncStorage.getItem('agreedToLicense')
}

export async function saveLicenseFlag(): Promise<void> {
  await AsyncStorage.setItem('agreedToLicense', JSON.stringify(true))
}

export async function getChartFlag(): Promise<string> {
  const isFirstChartView = await AsyncStorage.getItem('isFirstChartView')
  return isFirstChartView === null ? 'true' : isFirstChartView
}

export async function setChartFlag(): Promise<void> {
  await AsyncStorage.setItem('isFirstChartView', JSON.stringify(false))
}

export const temperatureTrackingCategoryObservable = Observable()
setObvWithInitValue('temperature', temperatureTrackingCategoryObservable, true)

export const mucusTrackingCategoryObservable = Observable()
setObvWithInitValue('mucus', mucusTrackingCategoryObservable, true)

export const cervixTrackingCategoryObservable = Observable()
setObvWithInitValue('cervix', cervixTrackingCategoryObservable, true)

export const sexTrackingCategoryObservable = Observable()
setObvWithInitValue('sex', sexTrackingCategoryObservable, true)

export const desireTrackingCategoryObservable = Observable()
setObvWithInitValue('desire', desireTrackingCategoryObservable, true)

export const painTrackingCategoryObservable = Observable()
setObvWithInitValue('pain', painTrackingCategoryObservable, true)

export const moodTrackingCategoryObservable = Observable()
setObvWithInitValue('mood', moodTrackingCategoryObservable, true)

export const noteTrackingCategoryObservable = Observable()
setObvWithInitValue('note', noteTrackingCategoryObservable, true)

export const lhTrackingCategoryObservable = Observable()
setObvWithInitValue('lh', lhTrackingCategoryObservable, true)

export const disturbanceTrackingCategoryObservable = Observable()
setObvWithInitValue('disturbance', disturbanceTrackingCategoryObservable, true)

const trackingCategoryObservables = {
  temperature: temperatureTrackingCategoryObservable,
  mucus: mucusTrackingCategoryObservable,
  cervix: cervixTrackingCategoryObservable,
  sex: sexTrackingCategoryObservable,
  desire: desireTrackingCategoryObservable,
  pain: painTrackingCategoryObservable,
  mood: moodTrackingCategoryObservable,
  note: noteTrackingCategoryObservable,
  lh: lhTrackingCategoryObservable,
  disturbance: disturbanceTrackingCategoryObservable,
} satisfies Record<TrackingCategory, unknown>

export async function saveTrackingCategory(
  category: TrackingCategory,
  isTracking: boolean
): Promise<void> {
  await AsyncStorage.setItem(category, JSON.stringify(isTracking))
  trackingCategoryObservables[category].set(isTracking)

  if (category === 'temperature' && !isTracking) {
    await disableTempReminder()
  }
}

async function disableTempReminder(): Promise<void> {
  if (tempReminderObservable.value?.enabled) {
    await saveTempReminder({ enabled: false })
  }
}

export type TrackingMode = 'track' | 'conceive' | 'avoid'

export const trackingModeObservable = Observable()
setObvWithInitValue('trackingMode', trackingModeObservable, 'track')

export async function saveTrackingMode(mode: TrackingMode): Promise<void> {
  await AsyncStorage.setItem('trackingMode', JSON.stringify(mode))
  trackingModeObservable.set(mode)
}

export type PregnancyState = { enabled: boolean; lmp: string | null }

export const pregnancyObservable = Observable()
setObvWithInitValue('pregnancy', pregnancyObservable, {
  enabled: false,
  lmp: null,
})

export async function savePregnancy(state: PregnancyState): Promise<void> {
  await AsyncStorage.setItem('pregnancy', JSON.stringify(state))
  pregnancyObservable.set(state)
}

export const fertilityTrackingObservable = Observable()
// 默认关闭：没有体温/黏液数据时 sympto 会把整个周期判为「易孕期」，
// 与受孕概率卡的数字自相矛盾。用户主动开启后才显示 NFP 判定。
setObvWithInitValue('fertilityTracking', fertilityTrackingObservable, false)

export async function saveFertilityTrackingEnabled(
  isEnabled: boolean
): Promise<void> {
  await AsyncStorage.setItem('fertilityTracking', JSON.stringify(isEnabled))
  fertilityTrackingObservable.set(isEnabled)
}

// 所有 persistent observable 的初始化器都登记在这里，
// 这样「恢复备份」写回设置后可以整批重读，不用重启 App。
type Initializer = {
  key: string
  obv: { set(value: unknown): void }
  defaultValue: unknown
  parse?: (value: unknown) => unknown
}

async function applyInitializer(initializer: Initializer): Promise<void> {
  const { key, obv, defaultValue, parse } = initializer
  let result: string | null = null
  try {
    result = await AsyncStorage.getItem(key)
  } catch {
    result = null
  }
  let value: unknown = defaultValue
  if (result !== null && result !== undefined) {
    try {
      value = JSON.parse(result)
    } catch {
      value = defaultValue
    }
  }
  obv.set(parse ? parse(value) : value)
}

async function setObvWithInitValue<T>(
  key: string,
  obv: { set(value: T): void },
  defaultValue: T,
  parse?: (value: unknown) => T
): Promise<void> {
  const initializer: Initializer = {
    key,
    obv,
    defaultValue,
    parse: parse as ((value: unknown) => unknown) | undefined,
  }
  initializers.push(initializer)
  await applyInitializer(initializer)
}

// 冷启动时调用：模块顶层的 setObvWithInitValue 是「发出去就不等」的，
// 主界面可能在设置还没读回来时就渲染出来了（首页会按默认值显示成
// 「未开启生育力追踪 / 只记录模式」，而且不会自己纠正）。启动时显式等一轮，
// 顺便保证拿到的是最新值 —— applyInitializer 只是读 AsyncStorage，可重复执行。
export async function initializeSettings(): Promise<void> {
  await Promise.all(
    initializers.map((initializer) => applyInitializer(initializer))
  )
}

// 恢复备份后调用：把 AsyncStorage 里刚写回去的设置重新读进 observable
export async function reloadSettings(): Promise<void> {
  for (const initializer of initializers) {
    await applyInitializer(initializer)
  }
}
