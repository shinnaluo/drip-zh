import React from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'

import { Colors, Fonts, Radius, Sizes, Spacing } from '../styles'
import { pickReadableTextColor } from './helpers/contrast'

const { shades } = Colors.iconColors.bleeding
// 色阶是固定值，格子里的数字也用固定前景色（不跟深浅色主题走）
const BLEEDING_TEXT_DARK = '#211C2B'
const BLEEDING_TEXT_LIGHT = '#FFFFFF'

/**
 * Custom calendar day cell.
 * - filled background: recorded bleeding day (shade = heaviness)
 * - light pink + dashed border: 预计还在经期的未来几天（不写库，按默认经期天数铺）
 * - red circle: predicted period day (dashed), middle of the predicted range (solid)
 * - small violet dot: sex recorded on that day
 */
const CalendarDay = ({
  dateString,
  day,
  // 由日历页按 useToday() 的日期比对后传入：格子自己取一次当前时间的话，
  // 跨过零点不会重算，今天圈会一直留在昨天
  isToday,
  bleeding,
  prediction,
  estimated,
  hasSex,
  hasLhPositive,
  accessibilityLabel,
  onPress,
}) => {
  const hasBleeding = typeof bleeding === 'number'
  const bleedingShade = hasBleeding ? shades[bleeding] : null
  // 浅色阶上用深字、深色阶上用白字：以前一律白字，最浅两档几乎看不清
  const bleedingTextColor = bleedingShade
    ? pickReadableTextColor(
        bleedingShade,
        BLEEDING_TEXT_LIGHT,
        BLEEDING_TEXT_DARK
      )
    : null

  return (
    <TouchableOpacity
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      style={styles.cell}
      onPress={() => onPress(dateString)}
      activeOpacity={0.6}
    >
      <View
        style={[
          styles.circle,
          bleedingShade ? { backgroundColor: bleedingShade } : null,
          estimated ? styles.estimated : null,
          prediction
            ? [
                styles.prediction,
                { borderStyle: prediction === 'solid' ? 'solid' : 'dashed' },
              ]
            : null,
        ]}
      >
        {/* 格子是固定 34dp 的圆：系统字体放大到 1.3 倍以上，两位数会顶出圆外 */}
        <Text
          maxFontSizeMultiplier={1.2}
          style={[
            styles.text,
            hasBleeding
              ? [styles.bleedingText, { color: bleedingTextColor }]
              : null,
            isToday && !hasBleeding ? styles.today : null,
          ]}
        >
          {day}
        </Text>
      </View>
      <View style={styles.dotRow}>
        {hasLhPositive && <View style={styles.lhDot} />}
        {hasSex && <View style={styles.sexDot} />}
      </View>
    </TouchableOpacity>
  )
}

CalendarDay.propTypes = {
  isToday: PropTypes.bool,
  dateString: PropTypes.string.isRequired,
  day: PropTypes.number.isRequired,
  bleeding: PropTypes.number,
  prediction: PropTypes.oneOf(['solid', 'dashed']),
  estimated: PropTypes.bool,
  hasSex: PropTypes.bool,
  hasLhPositive: PropTypes.bool,
  accessibilityLabel: PropTypes.string,
  onPress: PropTypes.func,
}

const styles = StyleSheet.create({
  cell: {
    alignItems: 'center',
    height: 46,
    justifyContent: 'flex-start',
    paddingTop: Spacing.xxs,
  },
  circle: {
    alignItems: 'center',
    borderRadius: Radius.md,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  prediction: {
    borderColor: Colors.accent,
    borderWidth: 1.5,
  },
  estimated: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
    borderStyle: 'dashed',
    borderWidth: 1,
  },
  bleedingText: {
    fontWeight: '600',
  },
  text: {
    color: Colors.inkSoft,
    fontFamily: Fonts.main.fontFamily,
    fontSize: Sizes.small + 1,
  },
  today: {
    color: Colors.accentDark,
    ...Fonts.bold,
  },
  dotRow: {
    alignItems: 'center',
    height: 6,
    justifyContent: 'center',
  },
  lhDot: {
    borderColor: Colors.orange,
    borderRadius: Radius.xs,
    borderWidth: 1,
    height: 6,
    marginRight: Spacing.xxs,
    width: 6,
  },
  sexDot: {
    backgroundColor: Colors.iconColors.sex.color,
    borderRadius: Radius.xs,
    height: 6,
    width: 6,
  },
})

// 日历一次会挂十几个月的格子，任何一次状态变化（切月、点某天）
// 都会让 CalendarList 重渲染所有可见格子。只比数据 props：
// onPress 现在由日历页 useCallback 稳定传入，comparator 里仍不比它。
export default React.memo(CalendarDay, (prev, next) => {
  return (
    prev.dateString === next.dateString &&
    prev.day === next.day &&
    prev.bleeding === next.bleeding &&
    prev.prediction === next.prediction &&
    prev.estimated === next.estimated &&
    prev.hasSex === next.hasSex &&
    prev.hasLhPositive === next.hasLhPositive
  )
})
