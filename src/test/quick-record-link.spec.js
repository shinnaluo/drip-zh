import React from 'react'
import { render, fireEvent } from '@testing-library/react-native'

import QuickRecord from '../components/quick-record'
import '../i18n/i18n'

// 「打开这天的全部记录」以前是无障碍角色缺失的
// 下划线深色文字（Colors.purple 其实是 app_ink），
// 和页面里其它可点文字（accent 色）不像一类东西。
jest.mock('../db', () => ({
  getCycleDay: () => null,
  saveSymptom: jest.fn(),
  clearSymptom: jest.fn(),
  mapRealmObjToJsObj: (value) => value,
}))

jest.mock('../local-storage', () => {
  const observable = () => ({ value: true })
  return {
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

describe('QuickRecord 链接', () => {
  test('是可点按钮，并且带上要打开的日期', () => {
    const setDate = jest.fn()
    const navigate = jest.fn()
    const { getByText } = render(
      <QuickRecord setDate={setDate} navigate={navigate} />
    )
    fireEvent.press(getByText('在这一天记录更多'))
    expect(setDate).toHaveBeenCalled()
    expect(navigate).toHaveBeenCalledWith('CycleDay')
  })
})
