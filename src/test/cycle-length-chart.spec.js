import React from 'react'

import CycleLengthChart from '../components/stats/cycle-length-chart'
import i18n from '../i18n/i18n'
import { render, screen } from './test-utils'

describe('CycleLengthChart', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  test('周期少于 3 个时不画图', () => {
    render(<CycleLengthChart lengths={[28, 30]} />)
    expect(screen.queryByText(i18n.t('stats.cycleLength.title'))).toBeNull()
  })

  test('每个周期一个数字，柱子与数字分开两层', () => {
    const lengths = [30, 28, 25, 34]
    render(<CycleLengthChart lengths={lengths} />)

    screen.getByText(i18n.t('stats.cycleLength.title'))
    // 数字各渲染一次（中位线不额外输出文字）
    lengths.forEach((value) => {
      expect(screen.getAllByText(String(value))).toHaveLength(1)
    })
  })
})
