import React from 'react'
import { fireEvent, render, screen } from './test-utils'

const mockCycleDay = { date: '2026-12-18' }

jest.mock('../db', () => ({
  getCycleDay: jest.fn(() => mockCycleDay),
  mapRealmObjToJsObj: jest.fn((obj) => JSON.parse(JSON.stringify(obj))),
  saveSymptom: jest.fn(),
  clearSymptom: jest.fn(),
  clearAutoFilledPeriod: jest.fn(),
}))

jest.mock('../local-storage', () => ({
  __esModule: true,
  sexTrackingCategoryObservable: { value: true },
  temperatureTrackingCategoryObservable: { value: true },
  periodLengthObservable: { value: 5 },
}))

const { saveSymptom, clearSymptom, clearAutoFilledPeriod } = require('../db')
const QuickRecord = require('../components/quick-record').default
const { getDialogs, resetDialogs } = require('../components/common/dialog')

// 「撤销」是回滚误记，已改成描边次要按钮（不再用危险样式）
const pressUndo = () => {
  const dialog = getDialogs().at(-1)
  dialog.buttons.find((button) => button.text === '撤销这条记录').onPress()
}

describe('快速记录页的撤销', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetDialogs()
  })

  afterEach(() => resetDialogs())

  test('这一天原本没有记录时，撤销回到空', () => {
    delete mockCycleDay.sex
    render(<QuickRecord navigate={jest.fn()} setDate={jest.fn()} />)

    fireEvent.press(screen.getByText('有同房'))
    expect(saveSymptom).toHaveBeenCalledWith('sex', expect.any(String), {
      partner: true,
    })

    pressUndo()
    expect(clearSymptom).toHaveBeenCalledWith('sex', expect.any(String))
    expect(saveSymptom).toHaveBeenCalledTimes(1)
  })

  test('这一天原本有别的值，撤销要把旧值写回去，而不是清空', () => {
    mockCycleDay.bleeding = { exclude: false, value: 3 }
    render(<QuickRecord navigate={jest.fn()} setDate={jest.fn()} />)

    fireEvent.press(screen.getByText('来月经了'))
    expect(saveSymptom).toHaveBeenCalledWith('bleeding', expect.any(String), {
      exclude: false,
      value: 2,
    })

    pressUndo()
    // 经期还会自动补后面几天，撤销要连补出来的那些一起撤
    expect(clearAutoFilledPeriod).toHaveBeenCalledWith(expect.any(String))
    expect(clearSymptom).not.toHaveBeenCalled()
    expect(saveSymptom).toHaveBeenLastCalledWith(
      'bleeding',
      expect.any(String),
      { exclude: false, value: 3 }
    )
  })
})
