import { PlatformColor } from 'react-native'

// 颜色全部映射到 Android 资源（values / values-night），
// 系统切换深浅色或调用 Appearance.setColorScheme 后重新创建 Activity，
// 资源重新解析，无需在 JS 里维护两套样式。
const c = (name) => PlatformColor(`@color/${name}`)

const red = '#C93C63'
export const shadesOfRed = ['#F7B9C8', '#EF83A0', '#E4567E', red] // light to dark

const blue = '#6D7BC4'
const shadesOfBlue = ['#DCE1F7', '#AEB8E6', blue, '#4B559C', '#2A3168'] // light to dark
const yellow = '#E3AC3F'
const shadesOfYellow = ['#FBEBC7', yellow] // light to dark
const violet = '#7B4C9E'
const shadesOfViolet = ['#DDCDE9', '#A780C1', violet] // light to dark
const pink = '#D7528F'
const shadesOfPink = ['#F7C9DF', '#E783B3', pink] // light to dark
const lightGreen = '#8FBF6B'
const mint = '#4FA79B'

export default {
  // 语义色（随深浅色变化）
  accent: c('app_accent'),
  accentDark: c('app_accent_dark'),
  accentSoft: c('app_accent_soft'),
  accentWash: c('app_accent_wash'),
  // 强调色底上的文字：深色主题的强调色是亮粉，白字对比度不够
  onAccent: c('app_on_accent'),
  background: c('app_background'),
  border: c('app_border'),
  ink: c('app_ink'),
  inkSoft: c('app_ink_soft'),
  inkFaint: c('app_ink_faint'),
  shadow: 'rgba(0, 0, 0, 0.25)',
  surface: c('app_surface'),
  // 液态玻璃底栏：半透明底 + 顶边高光，深浅色各自一套资源值
  glassSurface: c('app_glass_surface'),
  glassHighlight: c('app_glass_highlight'),

  // 周末列 / 备用面板底色
  surfaceAlt: c('app_grey_very_light'),
  fertileWindow: c('app_fertile_window'),
  orange: c('app_orange'),
  // 橙色正文：深色主题沿用亮橙，浅色主题换成能读的深橙
  orangeText: c('app_orange_text'),
  // 图表走 SVG，必须用静态色值（SVG 不认平台动态颜色）
  // 与 values/app_turquoise_dark 对齐（浅底上 2.8:1 的旧值在图表里太淡）
  turquoiseDark: '#2F7A72',
  turquoise: '#8FC7BE',
  white: '#FFFFFF',
  iconColors: {
    bleeding: {
      color: red,
      shades: shadesOfRed,
    },
    temperature: {
      color: c('app_turquoise_dark'),
    },
    mucus: {
      color: blue,
      shades: shadesOfBlue,
    },
    cervix: {
      color: yellow,
      shades: shadesOfYellow,
    },
    sex: {
      color: violet,
      shades: shadesOfViolet,
    },
    desire: {
      color: pink,
      shades: shadesOfPink,
    },
    pain: {
      color: lightGreen,
      shades: [lightGreen],
    },
    mood: {
      color: c('app_orange'),
      shades: [c('app_orange')],
    },
    note: {
      color: mint,
      shades: [mint],
    },
    lh: {
      color: c('app_orange'),
      shades: ['#F8C4A6', '#F2A276', c('app_orange')],
    },
    disturbance: {
      color: c('app_ink_faint'),
      shades: [c('app_ink_faint')],
    },
  },
}
