import React from 'react'
import { render } from '@testing-library/react-native'

import PeriodReminder from '../components/settings/reminders/period-reminder'
import '../i18n/i18n'

jest.mock('../local-storage', () => ({
  periodReminderObservable: { value: { enabled: false } },
  savePeriodReminder: jest.fn(),
  periodPredictionObservable: { value: false },
  saveAdvanceNoticeDays: jest.fn(),
  advanceNoticeDaysObservable: { value: 3 },
  periodReminderTimeObservable: { value: '06:00' },
  savePeriodReminderTime: jest.fn(),
  toReminderTime: (value) => value,
}))

jest.mock('../../node_modules/react-native-modal-datetime-picker', () => null)

// 下拉滑块是 ESM 包，jest 默认不转译；这条用例只关心文案
jest.mock(
  '../../node_modules/@ptomasroos/react-native-multi-slider',
  () => null
)

describe('PeriodReminder', () => {
  test('周期预测关掉时说明原因，而不是让开关变灰了没反应', () => {
    const { getByText } = render(
      <PeriodReminder requestPermission={() => Promise.resolve(true)} />
    )

    expect(getByText(/经期预测已关闭/)).toBeTruthy()
  })
})
