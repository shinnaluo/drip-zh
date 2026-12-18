import React from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, TouchableOpacity, View } from 'react-native'

import AppIcon from '../common/app-icon'
import { AppText } from '../common/app-text'

import cycleModule from '../../lib/cycle'
import { dateToTitle } from '../helpers/format-date'

import { Colors, Containers, Sizes, Spacing, Typography } from '../../styles'
import { HIT_SLOP } from '../../config'
import { useTranslation } from 'react-i18next'

import { useToday } from '../../common/use-today'

const SymptomPageTitle = ({
  date,
  onNextCycleDay,
  onPrevCycleDay,
  onToday,
}) => {
  const { t } = useTranslation()
  const todayString = useToday()
  const title = dateToTitle(date)
  const isToday = date === todayString

  const { getCycleDayNumber } = cycleModule()
  const cycleDayNumber = getCycleDayNumber(date)
  const subtitle =
    cycleDayNumber && t('cycleDay.subTitle', { cycleDay: cycleDayNumber })

  const formattedTitle =
    title.length > 21 ? title.substring(0, 18) + '...' : title

  return (
    <View style={styles.container}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t('cycleDay.previousDay')}
        hitSlop={HIT_SLOP}
        onPress={onPrevCycleDay}
      >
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
        <AppText maxFontSizeMultiplier={1.3} style={styles.title}>
          {formattedTitle}
        </AppText>
        {subtitle && (
          <AppText maxFontSizeMultiplier={1.2} style={styles.subtitle}>
            {subtitle}
          </AppText>
        )}
        {!isToday && (
          <AppText maxFontSizeMultiplier={1.2} style={styles.todayHint}>
            {t('cycleDay.backToToday')}
          </AppText>
        )}
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t('cycleDay.nextDay')}
        hitSlop={HIT_SLOP}
        onPress={onNextCycleDay}
      >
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
    // 以前写死 64 高：标题 24 + 周期天数 + 「点这里回到今天」三行叠起来，
    // 系统字体放大到 1.3 倍以上就顶出容器、压到下面的记录盒子
    minHeight: Spacing.base * 4,
    marginHorizontal: Spacing.base,
    marginTop: Spacing.base,
    ...Containers.rowContainer,
  },
  textContainer: {
    alignItems: 'center',
  },
  todayHint: {
    color: Colors.accentDark,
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
