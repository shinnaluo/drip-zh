import fs from 'fs'
import path from 'path'

// 「同一个地方的两枚按钮一宽一窄」是用户反复提的那一条。
// 2.0.1 给列表按钮加了 block，但卡片里的动作按钮、并排的取消/确认
// 还有一批没跟上。这里把两类位置钉住：
//   1. 卡片/页面里独占一行的动作按钮 → 必须 block（或等价 width 100%）
//   2. 并排两枚按钮 → 必须走 Containers.buttonRow + buttonRowItem 等分

const SRC = path.join(__dirname, '..')

const read = (relative) => fs.readFileSync(path.join(SRC, relative), 'utf8')

// JSX 里属性值不会出现裸的 `>`，所以这个正则不会截断标签
const buttonTags = (source) => source.match(/<Button\b[^>]*?>/g) ?? []

describe('卡片内的动作按钮铺满一行', () => {
  const stacked = [
    'components/settings/password/create.js',
    'components/settings/password/delete.js',
    'components/settings/password/update.js',
    'components/settings/password/enter-new-password.js',
    'components/quick-record.js',
    'components/stats/share-summary.js',
    'components/common/error-view.tsx',
  ]

  stacked.forEach((file) => {
    it(`${file} 的按钮都带 block`, () => {
      const tags = buttonTags(read(file))
      expect(tags.length).toBeGreaterThan(0)
      tags.forEach((tag) => {
        expect(tag).toContain('block')
      })
    })
  })
})

describe('并排两枚按钮等分宽度', () => {
  const rows = [
    'components/accept-license.js',
    'components/settings/common/confirm-with-password.js',
    'components/cycle-day/symptom-edit-form.tsx',
  ]

  rows.forEach((file) => {
    it(`${file} 走 buttonRow 且每枚按钮 rowItem`, () => {
      const source = read(file)
      expect(source).toContain('Containers.buttonRow')
      expect(source).toContain('Containers.buttonRowItem')

      const tags = buttonTags(source)
      expect(tags).toHaveLength(2)
      tags.forEach((tag) => {
        expect(tag).toContain('styles.rowItem')
      })
    })
  })

  it('buttonRow 用 gap 而不是把宽度交给文字', () => {
    const containers = read('styles/containers.ts')
    expect(containers).toContain('buttonRow: {')
    expect(containers).toContain('buttonRowItem: {')
    expect(containers).toMatch(/buttonRowItem:\s*\{[^}]*flex: 1/)
  })
})

describe('顺手掐掉的三处不一致', () => {
  it('导出卡片两枚按钮都会收起残留的密码确认', () => {
    const source = read('components/settings/data-management/export-data.js')
    const save = source.slice(
      source.indexOf('async function saveDataToDevice'),
      source.indexOf('async function buildCsvPayload')
    )
    expect(save).toContain('closePasswordConfirmation()')
  })

  it('备注搜索清空关键字时同时复位条数', () => {
    const source = read('components/note-search.js')
    expect(source).toContain("const clearQuery = () => onChangeQuery('')")
    expect(source).not.toContain("onPress={() => setQuery('')}")
  })

  it('分享面板标题也用中文日期', () => {
    const source = read('components/stats/share-summary.js')
    expect(source).toContain(
      "title: t('share.title', { date: dateToFullDate(summary.date) })"
    )
  })
})
