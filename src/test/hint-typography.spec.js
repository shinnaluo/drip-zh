import React from 'react'
import { StyleSheet } from 'react-native'
import { render } from '@testing-library/react-native'

import QuickRecord from '../components/quick-record'
import NoteSearch from '../components/note-search'
import '../i18n/i18n'

import { Typography } from '../styles'

// 「页面说明 / 提示」这类小字以前各写一套：数据页 14/21、提醒页 13/20、
// 密码页 13/19，同一屏上下挨着就能看出不齐。现在统一走 Typography.hint，
// 这条用例把「渲染出来的是同一套字号行高」钉住
const hintStyleOf = (element) => StyleSheet.flatten(element.props.style)

jest.mock('../db', () => ({
  getCycleDay: () => null,
  getCycleDaysSortedByDate: () => [],
  getDbVersion: () => 1,
  getCycleStartsSortedByDate: () => [],
  saveSymptom: jest.fn(),
  clearSymptom: jest.fn(),
  clearAutoFilledPeriod: jest.fn(),
  mapRealmObjToJsObj: (value) => value,
}))

jest.mock('../local-storage', () => {
  const observable = () => ({ value: true })
  return {
    periodLengthObservable: { value: 5 },
    temperatureTrackingCategoryObservable: observable(),
    sexTrackingCategoryObservable: observable(),
    mucusTrackingCategoryObservable: observable(),
    cervixTrackingCategoryObservable: observable(),
    desireTrackingCategoryObservable: observable(),
    painTrackingCategoryObservable: observable(),
    moodTrackingCategoryObservable: observable(),
    noteTrackingCategoryObservable: observable(),
    lhTrackingCategoryObservable: observable(),
    disturbanceTrackingCategoryObservable: observable(),
  }
})

describe('页面说明小字共用一套排版', () => {
  test('快速记录页顶部说明', () => {
    const { getByText } = render(
      <QuickRecord navigate={jest.fn()} setDate={jest.fn()} />
    )

    const style = hintStyleOf(getByText('一键写入所选日期，不用逐项点开'))
    expect(style.fontSize).toBe(Typography.hint.fontSize)
    expect(style.lineHeight).toBe(Typography.hint.lineHeight)
    expect(Typography.hint.lineHeight).toBeGreaterThan(Typography.hint.fontSize)
  })

  test('备注搜索的空态说明', () => {
    const { getByText } = render(
      <NoteSearch navigate={jest.fn()} setDate={jest.fn()} />
    )

    const style = hintStyleOf(getByText('还没有记过备注'))
    expect(style.fontSize).toBe(Typography.hint.fontSize)
    expect(style.lineHeight).toBe(Typography.hint.lineHeight)
  })
})
