import fs from 'fs'
import path from 'path'
import React from 'react'
import { ScrollView, Text } from 'react-native'
import { render } from '@testing-library/react-native'

import AppPage from '../components/common/app-page'

// 键盘正弹着时，ScrollView 默认的 keyboardShouldPersistTaps='never'
// 会把第一下点击吃掉去收键盘：备注搜索 autoFocus，点一条结果要按两下；
// 症状页备注框开着时点「保存」也一样
describe('页面的滚动容器不吞掉第一次点击', () => {
  test('AppPage 的 ScrollView 设成 handled', () => {
    const { UNSAFE_getByType } = render(
      <AppPage title="测试">
        <Text>正文</Text>
      </AppPage>
    )

    const scrollView = UNSAFE_getByType(ScrollView)
    expect(scrollView.props.keyboardShouldPersistTaps).toBe('handled')
  })

  test('症状编辑表单自己的 ScrollView 也设成 handled', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '../components/cycle-day/symptom-edit-form.tsx'),
      'utf8'
    )

    expect(source).toContain('keyboardShouldPersistTaps="handled"')
  })
})
