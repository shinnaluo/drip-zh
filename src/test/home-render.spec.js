import React from 'react'
import { render } from '@testing-library/react-native'

import Home from '../components/home'
import i18n from '../i18n/i18n'
import { LocalDate } from '@js-joda/core'
import {
  fertilityTrackingObservable,
  periodPredictionObservable,
  pregnancyObservable,
  temperatureTrackingCategoryObservable,
  trackingModeObservable,
} from '../local-storage'

// 首页曾经因为 getFertilityStatusForDay 返回 undefined 而整页崩溃：
// 这里守住「没有症状数据时首页仍然能渲染」这条底线。
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  getAllKeys: jest.fn(),
}))

// 用例里要切换「上次经期开始日」，所以让它读一个可变数组（jest 只允许 mock 前缀的变量）
let mockCycleStarts = []

jest.mock('../db', () => ({
  getBleedingDaysSortedByDate: () => [],
  getCycleStartsSortedByDate: () => mockCycleStarts,
  getCycleDaysSortedByDate: () => [],
  getTemperatureDaysSortedByDate: () => [],
  hasFertilitySymptoms: () => false,
  getDbVersion: () => 0,
}))

const props = { navigate: jest.fn(), setDate: jest.fn() }

describe('Home', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  beforeEach(() => {
    fertilityTrackingObservable.set(true)
    temperatureTrackingCategoryObservable.set(true)
    periodPredictionObservable.set(true)
    pregnancyObservable.set({ enabled: false, lmp: null })
    trackingModeObservable.set('track')
  })

  it('renders with fertility tracking on but no symptom data', () => {
    expect(() => render(<Home {...props} />)).not.toThrow()
  })

  // 怀孕期间没有月经周期：以前首页会同时显示「周期第 N 天」和「下次月经」，
  // 现在必须只剩孕周相关的内容。
  it('hides cycle content while pregnant', () => {
    pregnancyObservable.set({ enabled: true, lmp: '2026-09-01' })
    const { queryByText, getByText } = render(<Home {...props} />)

    expect(queryByText(i18n.t('labels.home.cycleDayLabel'))).toBeNull()
    // 孕周数字随当天变化，只断言这一行的固定前缀
    getByText(/怀孕第 \d+ 周 \+ \d+ 天/)
  })

  it('asks for the last period when pregnancy mode has no date', () => {
    pregnancyObservable.set({ enabled: true, lmp: null })
    const { getByText } = render(<Home {...props} />)

    getByText(i18n.t('labels.home.pregnancyNeedsLmpTitle'))
  })

  // 上次经期超过 99 天时 getCycleDayNumber 返回 null，以前会落到「还没有记录」空态，
  // 有数据的用户看到这句会以为数据丢了
  it('shows the long gap state instead of an empty state', () => {
    const past = LocalDate.now().minusDays(120).toString()
    mockCycleStarts = [{ date: past }]
    const { getByText, queryByText } = render(<Home {...props} />)

    getByText(i18n.t('labels.home.longGapTitle', { days: 120 }))
    expect(queryByText(i18n.t('labels.home.emptyTitle'))).toBeNull()

    mockCycleStarts = []
  })

  // 断档时预测窗口已经是空的（不再把预测画到过去），
  // 于是「预测」那一行以前会掉到「记录满 3 个周期就会预测」这句空话上，
  // 比长间隔卡片给出的出路还含糊
  it('gives the actionable copy for the prediction line on a long gap', () => {
    const past = LocalDate.now().minusDays(120).toString()
    mockCycleStarts = [{ date: past }]
    const { getByText, queryByText } = render(<Home {...props} />)

    getByText(i18n.t('labels.home.longGapPrediction'))
    expect(
      queryByText(i18n.t('labels.bleedingPrediction.noPrediction'))
    ).toBeNull()

    mockCycleStarts = []
  })

  // 避孕参考模式下「算不出来」必须说话：以前整张卡片不渲染，
  // 顶栏写着「避孕参考」，今天高风险还是低风险却一个字都没有
  it('explains why the avoid assessment is missing when tracking is off', () => {
    trackingModeObservable.set('avoid')
    fertilityTrackingObservable.set(false)
    const { getByText } = render(<Home {...props} />)

    getByText(i18n.t('labels.home.avoidUnavailableTrackingTitle'))
  })

  it('explains the missing avoid assessment when there is not enough data', () => {
    trackingModeObservable.set('avoid')
    const { getByText, queryByText } = render(<Home {...props} />)

    getByText(i18n.t('labels.home.avoidUnavailableDataTitle'))
    expect(
      queryByText(i18n.t('labels.home.avoidUnavailableTrackingTitle'))
    ).toBeNull()
  })

  it('renders with database keys mapping', () => {
    const { getByText } = render(<Home {...props} />)

    getByText(i18n.t('labels.home.cycleDayLabel'))
  })
})
