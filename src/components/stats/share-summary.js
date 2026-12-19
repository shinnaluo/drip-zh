import React from 'react'
import { StyleSheet, View } from 'react-native'
import PropTypes from 'prop-types'
import Share from 'react-native-share'
import { useTranslation } from 'react-i18next'

import Button from '../common/button'
import { dateToFullDate } from '../helpers/format-date'

import { Spacing } from '../../styles'

// 拼一段纯文本摘要，走系统分享面板发给医生或伴侣。
// 导 CSV 能带走全量数据，但对方多半打不开，摘要才是可读的那一份。
export function buildSummaryText(summary, t) {
  // 日期都换成中文写法：以前摘要里是 2026-01-05 这种 ISO 串，
  // 和 App 里其他地方的「2026年1月5日」不是一套
  const lines = [t('share.title', { date: dateToFullDate(summary.date) })]

  if (summary.count > 0) {
    lines.push(
      t('share.cycles', {
        count: summary.count,
        first: dateToFullDate(summary.first),
      })
    )
  }
  if (summary.min !== null && summary.max !== null) {
    lines.push(
      t('share.length', {
        min: summary.min,
        max: summary.max,
        avg: summary.mean === null ? '—' : summary.mean,
      })
    )
    if (summary.irregular > 0) {
      lines.push(
        t('share.irregular', {
          count: summary.irregular,
          min: summary.irregularMin,
          max: summary.irregularMax,
        })
      )
    }
  }
  if (summary.bleedingAverage !== null) {
    lines.push(
      t('share.bleeding', {
        avg: summary.bleedingAverage,
        latest: summary.bleedingLatest === null ? '—' : summary.bleedingLatest,
      })
    )
  }
  lines.push(t('share.recorded', { days: summary.recordedDays }))
  lines.push('')
  lines.push(t('share.disclaimer'))

  return lines.join('\n')
}

const ShareSummary = ({ summary }) => {
  const { t } = useTranslation(null, { keyPrefix: 'stats' })
  const hasAnything = summary.count > 0 || summary.recordedDays > 0

  const onPress = async () => {
    try {
      await Share.open({
        // 系统分享面板上的标题也要是中文日期，否则同一个分享里
        // 标题 2026-12-19、正文 2026年12月19日，像两份文件
        title: t('share.title', { date: dateToFullDate(summary.date) }),
        message: buildSummaryText(summary, t),
        failOnCancel: false,
      })
    } catch {
      // 用户取消或没有可用的分享目标，不弹错
    }
  }

  if (!hasAnything) return null

  return (
    <View style={styles.container}>
      {/* 用统一的次级按钮：以前这里自己画了套描边，圆角、描边粗细、
          字重都和上面那个主按钮不是一套 */}
      <Button
        accessibilityLabel={t('share.button')}
        block
        onPress={onPress}
        variant="secondary"
      >
        {t('share.button')}
      </Button>
    </View>
  )
}

ShareSummary.propTypes = {
  summary: PropTypes.shape({
    date: PropTypes.string,
    count: PropTypes.number,
    first: PropTypes.string,
    min: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    max: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    mean: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    irregular: PropTypes.number,
    irregularMin: PropTypes.number,
    irregularMax: PropTypes.number,
    bleedingAverage: PropTypes.number,
    bleedingLatest: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    recordedDays: PropTypes.number,
  }).isRequired,
}

const styles = StyleSheet.create({
  // 按钮自带 marginTop: 12，这里只留一点和上面主按钮的间距
  container: {
    marginTop: Spacing.xs,
  },
})

export default ShareSummary
