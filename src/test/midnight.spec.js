import { msUntilNextMidnight } from '../common/midnight'

describe('msUntilNextMidnight', () => {
  it('正午到下一个零点是 12 小时多一点', () => {
    const noon = new Date(2026, 11, 18, 12, 0, 0, 0)
    const ms = msUntilNextMidnight(noon)

    expect(ms).toBe(12 * 60 * 60 * 1000 + 50)
  })

  it('临近零点的最后一秒不会算出负数或 0', () => {
    const lateNight = new Date(2026, 11, 18, 23, 59, 59, 999)
    const ms = msUntilNextMidnight(lateNight)

    expect(ms).toBe(51)
  })

  it('刚好零点时算的是整整一天', () => {
    const midnight = new Date(2026, 11, 19, 0, 0, 0, 0)
    const ms = msUntilNextMidnight(midnight)

    expect(ms).toBe(24 * 60 * 60 * 1000 + 50)
  })
})
