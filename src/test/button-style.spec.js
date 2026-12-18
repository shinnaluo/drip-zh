import fs from 'fs'
import path from 'path'
import React from 'react'
import { StyleSheet } from 'react-native'
import { render } from '@testing-library/react-native'

import Button from '../components/common/button'

// 同一张卡片里的按钮以前按文字长度自适应，宽窄不一、挨在一起像没对齐。
// 现在卡片内一律 block（铺满一行），高度也统一到可点区域。
// 渲染后样式已经被 RN 解析成数组，直接拍平来断言
function flatStyle({ getByRole }) {
  return StyleSheet.flatten(getByRole('button').props.style)
}

describe('按钮尺寸', () => {
  test('block 时铺满一行，默认居中按文字宽', () => {
    expect(flatStyle(render(<Button block>导入数据</Button>))).toMatchObject({
      alignSelf: 'stretch',
    })
    expect(flatStyle(render(<Button>导入数据</Button>)).alignSelf).toBe(
      'center'
    )
  })

  test('两种尺寸内边距固定，不随文字变', () => {
    const medium = flatStyle(render(<Button>导入数据</Button>))
    const long = flatStyle(render(<Button>保存到本机并分享给别的应用</Button>))
    expect(medium.paddingVertical).toBe(long.paddingVertical)
    expect(medium.borderRadius).toBe(long.borderRadius)
  })
})

describe('按钮变体', () => {
  test('危险操作用 danger（深一档的实底），不和普通确认混在一起', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'components/common/button.tsx'),
      { encoding: 'utf8' }
    )
    expect(source).toContain("variant?: 'primary' | 'secondary' | 'danger'")
    expect(source).toContain('backgroundColor: Colors.accentDark')
  })

  test('弹窗把 destructive 映射到 danger', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'components/common/dialog.tsx'),
      { encoding: 'utf8' }
    )
    expect(source).toContain("button.style === 'destructive'")
    expect(source).toContain("'danger'")
  })
})
