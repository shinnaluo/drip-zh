import React from 'react'
import { render } from '@testing-library/react-native'

import Home from '../components/home'
import i18n from '../i18n/i18n'
import {
  fertilityTrackingObservable,
  periodPredictionObservable,
  pregnancyObservable,
  temperatureTrackingCategoryObservable,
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

jest.mock('../db', () => ({
  getBleedingDaysSortedByDate: () => [],
  getCycleStartsSortedByDate: () => [],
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

  it('renders with database keys mapping', () => {
    const { getByText } = render(<Home {...props} />)

    getByText(i18n.t('labels.home.cycleDayLabel'))
  })
})
