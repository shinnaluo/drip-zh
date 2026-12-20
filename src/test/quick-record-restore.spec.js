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

const mockPeriodEnd = { value: null }
jest.mock('../local-storage', () => ({
  __esModule: true,
  sexTrackingCategoryObservable: { value: true },
  temperatureTrackingCategoryObservable: { value: true },
  periodLengthObservable: { value: 5 },
  periodEndObservable: mockPeriodEnd,
  savePeriodEnd: jest.fn(),
}))

const { saveSymptom, clearSymptom, clearAutoFilledPeriod } = require('../db')
const { savePeriodEnd } = require('../local-storage')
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
    mockPeriodEnd.value = null
    // 真实链路里「新的一次经期开始」会把上一次的结束标记清掉，这里照着模拟
    savePeriodEnd.mockResolvedValue(undefined)
    saveSymptom.mockImplementation((symptom) => {
      if (symptom === 'bleeding') mockPeriodEnd.value = null
    })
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

  test('撤销要把被清掉的「经期结束标记」还回去', () => {
    // 12-01 来月经，12-05 点过「经期到这天结束」，12-20 误点「来月经了」
    mockPeriodEnd.value = '2026-12-05'
    delete mockCycleDay.bleeding
    render(<QuickRecord navigate={jest.fn()} setDate={jest.fn()} />)

    fireEvent.press(screen.getByText('来月经了'))
    expect(mockPeriodEnd.value).toBe(null)

    pressUndo()
    expect(savePeriodEnd).toHaveBeenCalledWith('2026-12-05')
  })

  test('本来就没有结束标记时，撤销不该凭空写一个', () => {
    delete mockCycleDay.bleeding
    render(<QuickRecord navigate={jest.fn()} setDate={jest.fn()} />)

    fireEvent.press(screen.getByText('来月经了'))
    pressUndo()
    expect(savePeriodEnd).not.toHaveBeenCalled()
  })
})
