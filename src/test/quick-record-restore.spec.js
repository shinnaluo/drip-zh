import React from 'react'
import { Alert } from 'react-native'
import { fireEvent, render, screen } from './test-utils'

const mockCycleDay = { date: '2026-12-18' }

jest.mock('../db', () => ({
  getCycleDay: jest.fn(() => mockCycleDay),
  mapRealmObjToJsObj: jest.fn((obj) => JSON.parse(JSON.stringify(obj))),
  saveSymptom: jest.fn(),
  clearSymptom: jest.fn(),
}))

jest.mock('../local-storage', () => ({
  __esModule: true,
  sexTrackingCategoryObservable: { value: true },
  temperatureTrackingCategoryObservable: { value: true },
}))

const { saveSymptom, clearSymptom } = require('../db')
const QuickRecord = require('../components/quick-record').default

const pressUndo = () => {
  const buttons = Alert.alert.mock.calls.at(-1)[2]
  buttons.find((button) => button.style === 'destructive').onPress()
}

describe('快速记录页的撤销', () => {
  let alertSpy

  beforeEach(() => {
    jest.clearAllMocks()
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
  })

  afterEach(() => alertSpy.mockRestore())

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
    expect(clearSymptom).not.toHaveBeenCalled()
    expect(saveSymptom).toHaveBeenLastCalledWith(
      'bleeding',
      expect.any(String),
      { exclude: false, value: 3 }
    )
  })
})
