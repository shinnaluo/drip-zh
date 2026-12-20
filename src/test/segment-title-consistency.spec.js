import fs from 'fs'
import path from 'path'

const read = (p) =>
  fs.readFileSync(path.join(__dirname, '..', p), { encoding: 'utf8' })

// 「症状体温法设置」这张分组标题卡曾是全 App 唯一用加粗 subheader 的地方，
// 还顺手传了 last：标题比别的卡粗一档、下方又少一段间距，
// 紧贴着下一张卡，页面节奏在这里断掉一次
describe('分组标题卡和普通卡片用同一套标题', () => {
  const page = read('components/settings/customization/index.js')

  test('分组标题改用 title，不再用加粗的 subheader', () => {
    expect(page).toContain(
      "title={t('sideMenu.settings.customization.titleSymptoThermalMethod')}"
    )
    expect(page).not.toContain('subheader')
  })

  test('页面中段不再有 last：last 只留给最后一张卡', () => {
    // 中段那张卡原本是空卡片 + last，隔着它前后卡片会贴在一起
    expect(page).not.toMatch(/^\s+last$/m)
    const tail = read(
      'components/settings/customization/sections/infertile-days-info.js'
    )
    expect(tail).toMatch(/last/)
  })

  test('Segment 只保留真正有人在用的 title', () => {
    const segment = read('components/common/segment.tsx')
    expect(segment).not.toContain('subheader')
    expect(segment).toContain('title?: string')
    expect(segment).toContain('{title && <AppText style={styles.title}>')
  })

  test('全仓不再有组件传 subheader', () => {
    const files = []
    const walk = (dir) => {
      for (const entry of fs.readdirSync(path.join(__dirname, '..', dir), {
        withFileTypes: true,
      })) {
        const rel = path.posix.join(dir, entry.name)
        if (entry.isDirectory()) {
          if (entry.name === 'test') continue
          walk(rel)
        } else if (/\.(js|tsx)$/.test(entry.name)) {
          files.push(rel)
        }
      }
    }
    walk('components')
    const offenders = files.filter((file) => read(file).includes('subheader'))
    expect(offenders).toEqual([])
  })
})
