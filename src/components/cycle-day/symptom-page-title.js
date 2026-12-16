import React from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { LocalDate } from '@js-joda/core'

import AppIcon from '../common/app-icon'
import { AppText } from '../common/app-text'

import cycleModule from '../../lib/cycle'
import { dateToTitle } from '../helpers/format-date'

import { Colors, Containers, Sizes, Spacing, Typography } from '../../styles'
import { HIT_SLOP } from '../../config'
import { useTranslation } from 'react-i18next'

const SymptomPageTitle = ({
  date,
  onNextCycleDay,
  onPrevCycleDay,
  onToday,
}) => {
  const { t } = useTranslation()
  const title = dateToTitle(date)
  const isToday = date === LocalDate.now().toString()

  const { getCycleDayNumber } = cycleModule()
  const cycleDayNumber = getCycleDayNumber(date)
  const subtitle =
    cycleDayNumber && t('cycleDay.subTitle', { cycleDay: cycleDayNumber })

  const formattedTitle =
    title.length > 21 ? title.substring(0, 18) + '...' : title

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onPrevCycleDay} hitSlop={HIT_SLOP}>
        <AppIcon name="chevron-left" color={Colors.accent} />
      </TouchableOpacity>
      {/* 以前标题是死的：从日历翻到一个月前，想回今天得连点三十下箭头 */}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t('calendar.backToToday')}
        disabled={isToday}
        hitSlop={HIT_SLOP}
        onPress={onToday}
        style={styles.textContainer}
      >
        <AppText style={styles.title}>{formattedTitle}</AppText>
        {subtitle && <AppText style={styles.subtitle}>{subtitle}</AppText>}
        {!isToday && (
          <AppText style={styles.todayHint}>
            {t('cycleDay.backToToday')}
          </AppText>
        )}
      </TouchableOpacity>
      <TouchableOpacity onPress={onNextCycleDay} hitSlop={HIT_SLOP}>
        <AppIcon name="chevron-right" color={Colors.accent} />
      </TouchableOpacity>
    </View>
  )
}

SymptomPageTitle.propTypes = {
  date: PropTypes.string.isRequired,
  onNextCycleDay: PropTypes.func.isRequired,
  onPrevCycleDay: PropTypes.func.isRequired,
  onToday: PropTypes.func,
}

const styles = StyleSheet.create({
  container: {
    height: Spacing.base * 4,
    marginHorizontal: Spacing.base,
    marginTop: Spacing.base,
    ...Containers.rowContainer,
  },
  textContainer: {
    alignItems: 'center',
  },
  todayHint: {
    color: Colors.accent,
    fontSize: Sizes.footnote,
    marginTop: Spacing.tiny / 2,
  },
  title: {
    ...Typography.titleWithoutMargin,
  },
  // 这个样式以前根本不存在：styles.subtitle 是 undefined，
  // 周期天数那行一直用默认文字样式渲染
  subtitle: {
    ...Typography.labelLight,
    marginTop: Spacing.tiny / 2,
  },
})

export default SymptomPageTitle
