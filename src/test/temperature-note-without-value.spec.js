import React from 'react'
import { act, fireEvent, render, screen } from './test-utils'

jest.mock('../db', () => ({
  getCycleStartsSortedByDate: jest.fn(() => []),
  getBleedingDaysSortedByDate: jest.fn(() => []),
  endPeriodOn: jest.fn(),
  saveSymptom: jest.fn(),
  clearSymptom: jest.fn(),
}))

jest.mock('../local-storage', () => ({
  __esModule: true,
  periodLengthObservable: { value: 5 },
}))

jest.mock('../components/helpers/general', () => ({
  showToast: jest.fn(),
}))

jest.mock('../components/cycle-day/learn-more', () => ({
  LearnMore: () => null,
}))

jest.mock('../components/modal/modal-with-info', () => ({
  ModalWithInfo: ({ children }) => children,
}))

// 表单本身不是这条测试的对象：只把 onSave 抓出来点一下
let mockFormProps = null
jest.mock('../components/cycle-day/symptom-edit-form', () => {
  const formReact = require('react')
  const { Button: FormButton } = require('react-native')
  return {
    SymptomEditForm: (props) => {
      mockFormProps = props
      return formReact.createElement(FormButton, {
        onPress: props.onSave,
        title: '保存',
      })
    },
  }
})

const { saveSymptom } = require('../db')
const { showToast } = require('../components/helpers/general')
const { getDialogs, resetDialogs } = require('../components/common/dialog')
const { SymptomEditView } = require('../components/cycle-day/symptom-edit-view')

// 只有「改过内容」才走保存逻辑：先用表单的 onChange 灌进一份新数据
const renderAndEdit = (data, onClose = jest.fn()) => {
  render(
    <SymptomEditView
      date="2026-12-18"
      symptom="temperature"
      onClose={onClose}
    />
  )
  act(() => mockFormProps.onChange(data))
  return onClose
}

describe('体温只写备注不填数值', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetDialogs()
    mockFormProps = null
  })

  afterEach(() => resetDialogs())

  test('点保存先问一句，不写库也不关窗', () => {
    const onClose = renderAndEdit({ note: '起夜三次', value: '' })

    fireEvent.press(screen.getByText('保存'))

    expect(saveSymptom).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    expect(showToast).not.toHaveBeenCalled()
    expect(getDialogs()).toHaveLength(1)
    expect(getDialogs()[0].title).toBe('这条备注存不下来')
  })

  test('明确选「丢掉这条备注」才按删除处理并关窗', () => {
    const onClose = renderAndEdit({ note: '起夜三次', value: '' })

    fireEvent.press(screen.getByText('保存'))
    const dialog = getDialogs()[0]
    const discard = dialog.buttons.find(
      (button) => button.text === '丢掉这条备注'
    )
    discard.onPress()

    expect(saveSymptom).toHaveBeenCalledWith('temperature', '2026-12-18', null)
    expect(onClose).toHaveBeenCalledTimes(1)
    // 什么都没存下来，就不该再报「已保存」
    expect(showToast).not.toHaveBeenCalled()
  })

  test('正常填了数值时一句话都不问，直接保存', () => {
    const onClose = renderAndEdit({ note: '睡得还行', value: '36.55' })

    fireEvent.press(screen.getByText('保存'))

    expect(getDialogs()).toHaveLength(0)
    expect(saveSymptom).toHaveBeenCalledWith(
      'temperature',
      '2026-12-18',
      expect.objectContaining({ value: 36.55, note: '睡得还行' })
    )
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
