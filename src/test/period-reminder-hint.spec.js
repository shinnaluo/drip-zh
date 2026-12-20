import React from 'react'
import { StyleSheet } from 'react-native'
import { render } from '@testing-library/react-native'

import PeriodReminder from '../components/settings/reminders/period-reminder'
import '../i18n/i18n'

import { Typography } from '../styles'

// 「下次提醒：X 月 X 日 06:00」以前是 13/20，而同一页的数据说明是 14/21
jest.mock('../local-storage', () => ({
  periodReminderObservable: { value: { enabled: true } },
  savePeriodReminder: jest.fn(),
  periodPredictionObservable: { value: true },
  saveAdvanceNoticeDays: jest.fn(),
  advanceNoticeDaysObservable: { value: 3 },
  periodReminderTimeObservable: { value: '06:00' },
  savePeriodReminderTime: jest.fn(),
  pregnancyObservable: { value: { enabled: false } },
  toReminderTime: (value) => value,
}))

jest.mock('../lib/cycle', () => () => ({
  // 用一个远在未来的窗口，排程一定排得上，提示行才会渲染
  getPredictedMenses: () => [['2099-01-10', '2099-01-11']],
}))

// 滑块是 ESM 包，jest 默认不转译；这条用例只关心提示行的排版，
// 给一个能渲染的空 View 就行（返回 null 会被当成非法组件类型）
jest.mock('../../node_modules/@ptomasroos/react-native-multi-slider', () => {
  const { View } = require('react-native')
  return View
})
jest.mock('../../node_modules/react-native-modal-datetime-picker', () => {
  const { View } = require('react-native')
  return View
})

describe('经期提醒的排程提示', () => {
  test('用的是和其它页面说明同一套小字排版', () => {
    const { getByText } = render(
      <PeriodReminder requestPermission={() => Promise.resolve(true)} />
    )

    const style = StyleSheet.flatten(getByText(/下次提醒/).props.style)
    expect(style.fontSize).toBe(Typography.hint.fontSize)
    expect(style.lineHeight).toBe(Typography.hint.lineHeight)
  })
})
