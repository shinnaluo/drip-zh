import React from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { AppText } from '../common/app-text'

import { Colors, Radius, Sizes, Spacing } from '../../styles'

const CHART_HEIGHT = 96
const MAX_BARS = 12

const getMedian = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2
}

// 周期长度趋势：只做「每周期一根竖条 + 中位线」，
// 比折线更能看清离散度，也不需要引入图表库。
// lengths 直接吃 getAllCycleLengths() 的结果（新→旧，已过滤超长周期），
// 与「已完成周期」卡片同一口径，避免两个数字对不上。
const CycleLengthChart = ({ lengths }) => {
  const { t } = useTranslation(null, { keyPrefix: 'stats.cycleLength' })

  if (!lengths || lengths.length < 3) return null

  // lengths 是新→旧，画图要旧→新
  const values = lengths.slice(0, MAX_BARS).slice().reverse()
  const min = Math.min(...values)
  const max = Math.max(...values)
  const median = getMedian(values)
  const range = Math.max(max - min, 1)

  const barHeight = (value) =>
    Math.max(6, ((value - min) / range) * (CHART_HEIGHT - 16) + 16)

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={t('accessibility', {
        count: values.length,
        min,
        max,
      })}
      style={styles.container}
    >
      <AppText style={styles.title}>{t('title')}</AppText>
      <AppText style={styles.hint}>
        {t('hint', {
          min,
          max,
          median: Number.isInteger(median) ? median : median.toFixed(1),
        })}
      </AppText>
      <View style={styles.chart}>
        {/* 柱子和数字分成两层：以前数字和柱子挤在同一个 slot 里，
            柱子的底边被数字顶高了 18px，中位线按「柱底贴容器底」算，
            结果比中位柱的顶边低了整整一个数字行高 */}
        <View style={styles.barsArea}>
          <View
            style={[styles.medianLine, { bottom: barHeight(median) + 2 }]}
          />
          {values.map((value, index) => (
            // 一个周期一个位置，key 用序号：没有稳定 id，
            // 用长度当 key 会在两个周期一样长时重复
            <View key={index} style={styles.barSlot}>
              <View
                style={[
                  styles.bar,
                  {
                    backgroundColor:
                      value > median
                        ? Colors.iconColors.bleeding.shades[2]
                        : Colors.iconColors.bleeding.shades[1],
                    height: barHeight(value),
                  },
                ]}
              />
            </View>
          ))}
        </View>
        <View style={styles.labelsRow}>
          {values.map((value, index) => (
            <AppText key={index} style={styles.barLabel}>
              {value}
            </AppText>
          ))}
        </View>
      </View>
    </View>
  )
}

CycleLengthChart.propTypes = {
  lengths: PropTypes.arrayOf(PropTypes.number),
}

const styles = StyleSheet.create({
  bar: {
    borderRadius: Radius.xs,
    width: '100%',
  },
  barLabel: {
    color: Colors.inkFaint,
    flex: 1,
    fontSize: Sizes.footnote,
    marginHorizontal: Spacing.xxs,
    marginTop: Spacing.tiny,
    textAlign: 'center',
  },
  barSlot: {
    flex: 1,
    justifyContent: 'flex-end',
    marginHorizontal: Spacing.xxs,
  },
  barsArea: {
    flexDirection: 'row',
    height: CHART_HEIGHT,
  },
  chart: {
    marginTop: Spacing.small,
  },
  labelsRow: {
    flexDirection: 'row',
  },
  container: {
    marginTop: Spacing.base,
  },
  hint: {
    color: Colors.inkSoft,
    fontSize: Sizes.small,
    marginTop: Spacing.tiny,
  },
  medianLine: {
    backgroundColor: Colors.orange,
    height: StyleSheet.hairlineWidth * 2,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  title: {
    color: Colors.ink,
    fontSize: Sizes.small + 1,
  },
})

export default CycleLengthChart
