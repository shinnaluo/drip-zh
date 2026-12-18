// 标准差这一栏有三种状态：算不出来（周期不够）、等于 0（几个周期一样长）、正常值。
// 以前用 `stdDeviation ? ... : '—'` 判断，0 被当成假值，全部一样长的用户
// 看到的是「—」，会以为统计坏了。
export const describeStandardDeviation = (stdDeviation, formatDecimal) => {
  if (stdDeviation === null || stdDeviation === undefined) {
    return { value: '—', valuePrefix: undefined }
  }
  return { value: formatDecimal(stdDeviation, 1), valuePrefix: '±' }
}
