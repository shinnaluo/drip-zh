import React from 'react'
import { render } from '@testing-library/react-native'

import PrivacyPolicy from '../components/settings/privacy-policy'
import { Segment } from '../components/common/segment'

// 五段正文以前各自传 last，等于把卡片之间 16pt 的间隔全抹掉，
// 整页糊成一块；标题也是自己写的 AppText，字号和别页卡片标题对不上
describe('隐私政策页的卡片版式与其余页面一致', () => {
  test('只有最后一张卡传 last，标题交给 Segment 渲染', () => {
    const { UNSAFE_getAllByType } = render(<PrivacyPolicy />)

    const segments = UNSAFE_getAllByType(Segment)
    expect(segments).toHaveLength(6)

    // 前五张是带小标题的正文段，最后一张只有「最后更新于」一句，没有标题
    segments.slice(0, 5).forEach((segment) => {
      expect(typeof segment.props.title).toBe('string')
      expect(segment.props.title.length).toBeGreaterThan(0)
    })
    expect(segments[5].props.title).toBeUndefined()

    const lastFlags = segments.map((segment) => Boolean(segment.props.last))
    expect(lastFlags).toEqual([false, false, false, false, false, true])
  })
})
