import React from 'react'
import { StyleSheet } from 'react-native'
import { render } from '@testing-library/react-native'

import NoteSearch from '../components/note-search'
import TemperatureGuide from '../components/temperature-guide'
import License from '../components/settings/license'
import AppPage from '../components/common/app-page'
import '../i18n/i18n'

import { Spacing } from '../styles'

// 这两页的内容以前直接挂在 AppPage 下面，而 AppPage（Containers.pageContainer）
// 只有 flex:1、没有任何内边距：搜索框、每一行备注、体温指南的每一段正文
// 都顶着屏幕左右边，和全站卡片/正文统一内缩 16 的版式对不上
jest.mock('../db', () => ({
  getCycleDaysSortedByDate: () => [],
  getDbVersion: () => 1,
}))

const insetOf = (element) =>
  StyleSheet.flatten(element.props.style).paddingHorizontal

describe('页面正文左右内缩和全站一致', () => {
  test('备注搜索的内容区内缩 16', () => {
    const { getByTestId } = render(
      <NoteSearch navigate={jest.fn()} setDate={jest.fn()} />
    )

    expect(insetOf(getByTestId('noteSearchBody'))).toBe(Spacing.base)
  })

  test('体温指南的正文内缩 16', () => {
    const { getByTestId } = render(<TemperatureGuide />)

    expect(insetOf(getByTestId('temperatureGuideBody'))).toBe(Spacing.base)
  })

  // 标题自己带 20 的上下边距，许可页又叠了一层 contentContainerStyle 顶部 20，
  // 整页比其它页面低一截
  test('许可页顶部不再额外叠一层内边距', () => {
    const { UNSAFE_getByType } = render(<License />)

    expect(
      UNSAFE_getByType(AppPage).props.contentContainerStyle
    ).toBeUndefined()
  })
})
