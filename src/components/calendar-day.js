import React from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { LocalDate } from '@js-joda/core'

import { Colors, Fonts, Radius, Sizes, Spacing } from '../styles'

const { shades } = Colors.iconColors.bleeding

/**
 * Custom calendar day cell.
 * - filled background: recorded bleeding day (shade = heaviness)
 * - red circle: predicted period day (dashed), middle of the predicted range (solid)
 * - small violet dot: sex recorded on that day
 */
const CalendarDay = ({
  dateString,
  day,
  bleeding,
  prediction,
  hasSex,
  hasLhPositive,
  accessibilityLabel,
  onPress,
}) => {
  const isToday = dateString === LocalDate.now().toString()
  const hasBleeding = typeof bleeding === 'number'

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
          hasBleeding ? { backgroundColor: shades[bleeding] } : null,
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
            hasBleeding ? styles.textOnBleeding : null,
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
  dateString: PropTypes.string.isRequired,
  day: PropTypes.number.isRequired,
  bleeding: PropTypes.number,
  prediction: PropTypes.oneOf(['solid', 'dashed']),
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
  text: {
    color: Colors.inkSoft,
    fontFamily: Fonts.main.fontFamily,
    fontSize: Sizes.small + 1,
  },
  textOnBleeding: {
    color: Colors.white,
    fontWeight: '600',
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
    prev.hasSex === next.hasSex &&
    prev.hasLhPositive === next.hasLhPositive
  )
})
