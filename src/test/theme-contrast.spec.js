import fs from 'fs'
import path from 'path'

import { contrastRatio } from '../components/helpers/contrast'

// 主题色是 Android 资源，深色在 values-night 里覆盖。
// 浅色主题里「淡淡的灰」很容易越调越浅，最后在手机上根本看不清，
// 这里把「正文级」颜色对底色的对比度钉住（WCAG AA 小字 4.5:1）。
const readColors = (dir) => {
  const xml = fs.readFileSync(
    path.join(
      __dirname,
      '../../android/app/src/main/res',
      dir,
      'colors_app.xml'
    ),
    'utf8'
  )
  const colors = {}

  xml.replace(/<color name="([^"]+)">([^<]+)<\/color>/g, (_, name, value) => {
    colors[name] = value.trim()
    return ''
  })

  return colors
}

const light = readColors('values')
const dark = readColors('values-night')

// 当正文 / 说明文字 / 链接用的颜色：WCAG AA 小字要求 4.5:1
const TEXT_TOKENS = [
  'app_ink',
  'app_ink_soft',
  'app_ink_faint',
  'app_accent_dark',
  'app_orange_text',
]

// 只当图标、按钮底色、图表线用的强调色：WCAG 对图形/UI 组件要求 3:1
const GRAPHIC_TOKENS = ['app_accent', 'app_turquoise_dark']

const SURFACES = ['app_background', 'app_surface']

describe('主题色对比度', () => {
  Object.entries({ 浅色: light, 深色: dark }).forEach(([label, colors]) => {
    TEXT_TOKENS.forEach((token) => {
      SURFACES.forEach((surface) => {
        it(`${label}主题 ${token} 在 ${surface} 上不低于 4.5:1`, () => {
          const ratio = contrastRatio(colors[token], colors[surface])

          expect(ratio).toBeGreaterThanOrEqual(4.5)
        })
      })
    })
  })

  Object.entries({ 浅色: light, 深色: dark }).forEach(([label, colors]) => {
    GRAPHIC_TOKENS.forEach((token) => {
      SURFACES.forEach((surface) => {
        it(`${label}主题 ${token} 在 ${surface} 上不低于 3:1`, () => {
          expect(
            contrastRatio(colors[token], colors[surface])
          ).toBeGreaterThanOrEqual(3)
        })
      })
    })
  })

  it('强调色按钮的文字色在两种主题下都够看', () => {
    // 浅色：白字压在粉底上；深色：深墨字压在亮粉底上
    expect(
      contrastRatio(light.app_on_accent, light.app_accent)
    ).toBeGreaterThanOrEqual(3)
    expect(
      contrastRatio(dark.app_on_accent, dark.app_accent)
    ).toBeGreaterThanOrEqual(4.5)
  })
})
