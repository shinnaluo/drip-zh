import { TextStyle } from 'react-native'

import Colors from './colors'
import Spacing from './spacing'
import { scale } from '../common/scale-utils'

const FONT_FAMILY = 'Jost'

export const fonts = {
  main: { fontFamily: FONT_FAMILY, fontWeight: '400' },
  bold: { fontFamily: FONT_FAMILY, fontWeight: '700' },
} as const satisfies Record<string, TextStyle>

export const sizes = {
  footnote: scale(10),
  small: scale(13),
  base: scale(16),
  subtitle: scale(22),
  title: scale(24),
  huge: scale(32),
  display: scale(52),
  icon: scale(40),
  menuIcon: scale(24),
  // 底栏标签用的 11，以前是全项目唯一一个硬编码字号
  caption: scale(11),
} as const

const accentText = {
  ...fonts.bold,
  textAlignVertical: 'center',
  textTransform: 'uppercase',
} satisfies TextStyle

const accentTextBig = {
  ...accentText,
  fontSize: scale(30),
} satisfies TextStyle

const accentTextGiant = {
  ...accentText,
  fontSize: sizes.icon,
} satisfies TextStyle

const accentTextHuge = {
  ...accentText,
  fontSize: sizes.huge,
} satisfies TextStyle

const accentTextSmall = {
  ...accentText,
  fontSize: sizes.small,
} satisfies TextStyle

const title = {
  color: Colors.ink,
  letterSpacing: -0.4,
  marginVertical: Spacing.large,
} satisfies TextStyle

const label = {
  fontSize: sizes.small,
  textTransform: 'uppercase',
} satisfies TextStyle

export default {
  accentOrange: {
    ...accentTextSmall,
    color: Colors.orange,
  },
  // 统计页的「大数字」：概览数字和房事天数共用一套排版，颜色永远跟正文墨色走
  accentInkBig: {
    ...accentTextBig,
    color: Colors.ink,
  },
  accentInkGiant: {
    ...accentTextGiant,
    color: Colors.ink,
  },
  accentInkHuge: {
    ...accentTextHuge,
    color: Colors.ink,
  },
  mainText: {
    ...fonts.main,
    fontSize: sizes.base,
  },
  label: {
    ...label,
  },
  labelBold: {
    color: Colors.ink,
    fontWeight: 'bold',
    ...label,
  },
  labelLight: {
    color: Colors.inkSoft,
    fontSize: sizes.footnote,
  },
  subtitle: {
    fontSize: sizes.subtitle,
    ...title,
  },
  title: {
    alignSelf: 'center',
    ...fonts.bold,
    fontSize: sizes.title,
    marginHorizontal: Spacing.base,
    ...title,
  },
  titleWithoutMargin: {
    alignSelf: 'center',
    color: Colors.ink,
    ...fonts.bold,
    fontSize: sizes.title,
    letterSpacing: -0.4,
  },
  body: {
    color: Colors.inkSoft,
    ...fonts.main,
    fontSize: sizes.base,
    lineHeight: scale(24),
  },
  // 页面级说明/提示小字（数据页顶部说明、提醒页提示条、外观页说明、
  // 备注搜索的空态与统计行…）：同一类文字以前在 13/14 两种字号、
  // 19/20/21 三种行高之间摇摆，同一屏上下挨着就能看出不齐
  hint: {
    ...fonts.main,
    color: Colors.inkSoft,
    fontSize: sizes.small + 1,
    lineHeight: sizes.small + 8,
  } satisfies TextStyle,
} satisfies Record<string, TextStyle>
