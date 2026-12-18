import fs from 'fs'
import path from 'path'

const read = (file) =>
  fs.readFileSync(path.join(__dirname, '..', file), { encoding: 'utf8' })

describe('弹层外观统一', () => {
  test('AppModal 用卡片圆角，不再用小块圆角', () => {
    // 自绘弹窗、设置卡片都用 Radius.card（20），弹层用 12 会明显差一档
    const source = read('components/modal/app-modal.tsx')
    expect(source).toContain('borderRadius: Radius.card')
    expect(source).not.toContain('borderRadius: Radius.md')
  })

  test('自绘弹窗限高并可滚动，长正文不会把按钮顶出屏幕', () => {
    const source = read('components/common/dialog.tsx')
    expect(source).toContain(
      'import { Modal, Pressable, ScrollView, StyleSheet, View }'
    )
    expect(source).toContain("maxHeight: '80%'")
  })
})
