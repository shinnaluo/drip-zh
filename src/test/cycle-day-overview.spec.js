jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)

jest.mock('react-native-simple-toast', () => ({
  show: jest.fn(),
  SHORT: 0,
  LONG: 1,
  TOP: 2,
  BOTTOM: 3,
  CENTER: 4,
}))

import React from 'react'

import { render } from './test-utils'
import CycleDayOverView from '../components/cycle-day/cycle-day-overview'

jest.mock('../db', () => ({
  getCycleStartsSortedByDate: jest.fn(() => []),
  getCycleDay: jest.fn(() => null),
  getPreviousTemperatureForDate: jest.fn(() => null),
  getTemperatureDaysSortedByDate: jest.fn(() => []),
  getBleedingDaysSortedByDate: jest.fn(() => []),
  getCycleDaysSortedByDate: jest.fn(() => []),
  mapRealmObjToJsObj: (obj) => obj,
  saveSymptom: jest.fn(),
}))

describe('CycleDayOverview renders', () => {
  test('renders an empty day without throwing', () => {
    const { toJSON } = render(
      <CycleDayOverView date="2026-12-06" setDate={jest.fn()} />
    )

    expect(toJSON()).toBeTruthy()
  })
})
