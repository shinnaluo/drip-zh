/**
 * 'HH:mm' → 时间选择器用的 Date。
 *
 * react-native-modal-datetime-picker 不传 `date` 时会从「当前时刻」开始，
 * 想改一个已经记下的时间就得自己往回拨。年月日固定成一个不跨年的占位，
 * 只有时分被读走（原生选择器只看时分），避免跨时区/跨零点把时间挪走。
 *
 * 没有值或格式不对时回落到 `now`，让选择器从当前时刻开始。
 */
export const pickerDateFromTime = (time, now = new Date()) => {
  const [hour, minute] = String(time || '')
    .split(':')
    .map((part) => Number(part))

  const isValid =
    Number.isInteger(hour) &&
    Number.isInteger(minute) &&
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59

  if (!isValid) return now

  return new Date(2026, 0, 1, hour, minute, 0)
}
