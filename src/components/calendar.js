import React, { useCallback, useMemo, useRef } from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { CalendarList } from 'react-native-calendars'
import { useTranslation } from 'react-i18next'

import { useToday } from '../common/use-today'

import {
  getBleedingDaysSortedByDate,
  getCycleDaysSortedByDate,
  getCycleStartsSortedByDate,
  getDbVersion,
} from '../db'
import cycleModule from '../lib/cycle'
import {
  firstDayOfWeekObservable,
  periodEndObservable,
  periodLengthObservable,
  periodPredictionObservable,
  pregnancyObservable,
} from '../local-storage'
import { estimatedPeriodDates } from '../lib/period-fill'
import CalendarDay from './calendar-day'
import { AppText } from './common/app-text'
import { buildPredictionByDate, calendarTheme } from './helpers/calendar'
import { isSymptomToggleOn } from './helpers/symptom-toggles'
import { humanizeDate } from './helpers/format-date'
import { LocalDate } from '@js-joda/core'
import { Colors, Fonts, Radius, Sizes, Spacing } from '../styles'

const { shades } = Colors.iconColors.bleeding

// 孕期不显示预测：图上不画虚线圈，图例里也不该留着这两项。
// 性行为、排卵试纸同理：记录项目里关掉的症状不会出现在日历上，
// 图例却常年挂着两项，用户会去找「为什么日历上没有这个标记」
const CalendarLegend = ({
  showEstimated,
  showLh,
  showPrediction = true,
  showSex,
  t,
}) => {
  return (
    <View style={styles.legend}>
      <View style={styles.legendItem}>
        <View style={[styles.legendSwatch, { backgroundColor: shades[2] }]} />
        <AppText style={styles.legendText}>
          {t('calendar.legend.bleeding')}
        </AppText>
      </View>
      {showEstimated && (
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, styles.legendEstimated]} />
          <AppText style={styles.legendText}>
            {t('calendar.legend.estimated')}
          </AppText>
        </View>
      )}
      {showPrediction && (
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, styles.legendDashed]} />
          <AppText style={styles.legendText}>
            {t('calendar.legend.predicted')}
          </AppText>
        </View>
      )}
      {showPrediction && (
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, styles.legendSolid]} />
          <AppText style={styles.legendText}>
            {t('calendar.legend.peak')}
          </AppText>
        </View>
      )}
      {showLh && (
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, styles.legendLh]} />
          <AppText style={styles.legendText}>{t('calendar.legend.lh')}</AppText>
        </View>
      )}
      {showSex && (
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, styles.legendSex]} />
          <AppText style={styles.legendText}>
            {t('calendar.legend.sex')}
          </AppText>
        </View>
      )}
    </View>
  )
}

CalendarLegend.propTypes = {
  showEstimated: PropTypes.bool,
  showLh: PropTypes.bool,
  showPrediction: PropTypes.bool,
  showSex: PropTypes.bool,
  t: PropTypes.func.isRequired,
}

const CalendarView = ({ setDate, navigate }) => {
  const { i18n, t } = useTranslation()
  const calendarRef = useRef(null)
  const bleedingDays = getBleedingDaysSortedByDate()

  // 这三张索引表以前每次渲染都全表重建一遍，月历一滚动就是几千次循环；
  // 现在按「库版本」记忆化，数据没变就直接复用。
  const dbVersion = getDbVersion()
  // 怀孕期间不会有「下次月经」：首页已经把它藏了，日历不能再画一圈可能范围
  const isPregnant = !!pregnancyObservable.value?.enabled
  // 跨过零点要重算一次，否则「今天」的圈会停在昨天
  const todayString = useToday()
  // 记录项目里关掉的症状，日历上不该再出现标记（图例与格子用同一份判断）
  const showSex = isSymptomToggleOn('sex')
  const showLh = isSymptomToggleOn('lh')
  const bleedingByDate = useMemo(() => {
    const map = {}
    bleedingDays.forEach((day) => {
      map[day.date] = day.bleeding.value
    })
    return map
    // 索引表只随库版本变化重建，不跟 bleedingDays 这个每次新拿的 Results 走
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbVersion])

  const predictionByDate = useMemo(() => {
    if (isPregnant) return {}
    // 预测本身也要算一遍周期长度和分位区间，以前每次渲染都跑一次
    const predictionWindows = periodPredictionObservable.value
      ? cycleModule().getPredictionWindows()
      : []
    // 实心只看中心日（不是数组正中间）；已经过去的日期不画
    return buildPredictionByDate(predictionWindows, todayString)
    // 索引表只随库版本变化重建，不跟 bleedingDays 这个每次新拿的 Results 走
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbVersion, isPregnant, todayString])

  // 本次经期「今天之后还没到」的日子：按默认经期天数铺，用户提前结束就不再往后铺。
  // 这些日子不写库（未来出血会被判成新的周期起点），只在日历上画成浅粉
  const estimatedByDate = useMemo(() => {
    if (isPregnant) return {}
    const starts = getCycleStartsSortedByDate()
    if (!starts.length) return {}
    const map = {}
    estimatedPeriodDates({
      start: starts[0].date,
      length: periodLengthObservable.value,
      today: todayString,
      endedOn: periodEndObservable.value,
    }).forEach((date) => {
      map[date] = true
    })
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbVersion, isPregnant, todayString])

  // 图例跟着实际画出来的圈走，而不是「预测开关开着就显示」
  const hasPredictionMark = Object.keys(predictionByDate).length > 0

  const { sexByDate, lhPositiveByDate } = useMemo(() => {
    const sex = {}
    const lh = {}
    getCycleDaysSortedByDate().forEach((day) => {
      if (day.sex != null) sex[day.date] = true
      // 排卵试纸强阳（value === 2）标出来，便于对照易孕窗
      if (day.lh != null && day.lh.value === 2) lh[day.date] = true
    })
    return { sexByDate: sex, lhPositiveByDate: lh }
    // 索引表只随库版本变化重建，不跟 bleedingDays 这个每次新拿的 Results 走
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbVersion])

  // The calendar library calls its own onPress with the day object, our custom
  // day cell calls it with the date string. Accept both, ignore anything else.
  const handleDayPress = useCallback(
    (day) => {
      const dateString = typeof day === 'string' ? day : day && day.dateString
      if (!dateString) return
      setDate(dateString)
      navigate('CycleDay')
    },
    [navigate, setDate]
  )

  const renderDay = useCallback(
    ({ date }) => (
      <CalendarDay
        dateString={date.dateString}
        day={date.day}
        isToday={date.dateString === todayString}
        bleeding={bleedingByDate[date.dateString]}
        prediction={predictionByDate[date.dateString]}
        estimated={!!estimatedByDate[date.dateString]}
        hasSex={showSex && !!sexByDate[date.dateString]}
        hasLhPositive={showLh && !!lhPositiveByDate[date.dateString]}
        accessibilityLabel={[
          humanizeDate(date.dateString),
          bleedingByDate[date.dateString]
            ? t('calendar.legend.bleeding')
            : null,
          predictionByDate[date.dateString]
            ? t('calendar.legend.predicted')
            : null,
          estimatedByDate[date.dateString]
            ? t('calendar.legend.estimated')
            : null,
          showSex && sexByDate[date.dateString]
            ? t('calendar.legend.sex')
            : null,
          showLh && lhPositiveByDate[date.dateString]
            ? t('calendar.legend.lh')
            : null,
        ]
          .filter(Boolean)
          .join('，')}
        onPress={handleDayPress}
      />
    ),
    [
      bleedingByDate,
      estimatedByDate,
      predictionByDate,
      sexByDate,
      lhPositiveByDate,
      handleDayPress,
      showLh,
      showSex,
      t,
      todayString,
    ]
  )

  return (
    <View style={styles.container}>
      {/* 一个预测圈都没有时（例如一百多天没记新周期，窗口全在过去），
          图例不该再挂着「预计经期」——用户会去找图上根本没有的圈 */}
      <CalendarLegend
        showEstimated={Object.keys(estimatedByDate).length > 0}
        showLh={showLh}
        showPrediction={!isPregnant && hasPredictionMark}
        showSex={showSex}
        t={t}
      />
      <CalendarList
        ref={calendarRef}
        key={i18n.language}
        // Note that dayNames and dayNamesShort should still start from Sunday.
        firstDay={firstDayOfWeekObservable.value}
        onDayPress={handleDayPress}
        dayComponent={renderDay}
        theme={calendarTheme}
        // Max amount of months allowed to scroll to the past.
        pastScrollRange={120}
      />
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t('calendar.backToToday')}
        onPress={() =>
          calendarRef.current?.scrollToDay(LocalDate.now().toString(), 0, true)
        }
        style={styles.todayButton}
      >
        <AppText style={styles.todayText}>{t('calendar.backToToday')}</AppText>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  legend: {
    backgroundColor: Colors.background,
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.small,
    paddingTop: Spacing.small,
  },
  legendItem: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: Spacing.tiny,
    marginRight: Spacing.small,
  },
  legendSwatch: {
    borderRadius: Radius.sm,
    height: 12,
    marginRight: Spacing.tiny,
    width: 12,
  },
  legendEstimated: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
    borderStyle: 'dashed',
    borderWidth: 1,
    opacity: 0.9,
  },
  legendDashed: {
    borderColor: shades[3],
    borderStyle: 'dashed',
    borderWidth: 2,
  },
  legendSolid: {
    borderColor: shades[3],
    borderStyle: 'solid',
    borderWidth: 2,
  },
  legendLh: {
    borderColor: Colors.orange,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  legendSex: {
    backgroundColor: Colors.iconColors.sex.color,
  },
  todayButton: {
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    bottom: Spacing.base,
    elevation: 4,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.small,
    position: 'absolute',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  todayText: {
    color: Colors.accentDark,
    fontSize: Sizes.small,
  },
  legendText: {
    color: Colors.ink,
    fontFamily: Fonts.main.fontFamily,
    fontSize: Sizes.small,
  },
})

CalendarView.propTypes = {
  setDate: PropTypes.func.isRequired,
  navigate: PropTypes.func.isRequired,
}

export default CalendarView
