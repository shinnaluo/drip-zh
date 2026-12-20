import React from 'react'
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import PropTypes from 'prop-types'

import { AppText } from './common/app-text'
import Button from './common/button'

import { humanizeDate, todayToFullDate } from './helpers/format-date'
import cycleModule from '../lib/cycle'
import { detectTemperatureShift } from '../lib/nfp-rules'
import {
  DEFAULT_OVULATION_SD,
  MAX_DAY_CONCEPTION_PROBABILITY,
  getConceptionProbability,
  getFertilityEstimate,
} from '../lib/conception-probability'
import { getFertilityStatusForDay } from '../lib/sympto-adapter'
import {
  determinePredictionText,
  getLatestCompletedBleedingLength,
  getPregnancyInfo,
  hasOnlyPastPredictions,
  parseLmpDate,
} from './helpers/home'
import {
  fertilityTrackingObservable,
  periodPredictionObservable,
  pregnancyObservable,
  temperatureTrackingCategoryObservable,
  trackingModeObservable,
} from '../local-storage'
import {
  getCycleStartsSortedByDate,
  getTemperatureDaysSortedByDate,
} from '../db'

import { Colors, Containers, Fonts, Radius, Sizes, Spacing } from '../styles'
import { ChronoUnit, LocalDate } from '@js-joda/core'
import { useTranslation } from 'react-i18next'

import { useToday } from '../common/use-today'

// 易孕窗口在「离排卵日几天」这条轴上的位置：排卵前 5 天 → 排卵后 1 天
const AVOID_WINDOW_START = 5
const AVOID_WINDOW_END = -1
const AVOID_WINDOW_OFFSETS = [5, 4, 3, 2, 1, 0, -1]

const isAvoidOffsetInWindow = (offset) =>
  offset <= AVOID_WINDOW_START && offset >= AVOID_WINDOW_END

const Home = ({ navigate, setDate }) => {
  const { t } = useTranslation()

  // 本周期体温只扫一次：3 over 6 的升温和「被干扰剔除的天数」
  // 以前各扫一遍全表，等于同一份数据算两次
  function getTemperatureInsightsForCurrentCycle(cycle) {
    const { getCycleDayNumber: dayNumber } = cycle
    if (!dayNumber) return { shift: null, disturbanceCount: 0 }

    const usableTemperatures = []
    let disturbanceCount = 0

    getTemperatureDaysSortedByDate().forEach((day) => {
      const number = dayNumber(day.date)
      if (!number || number > 99) return

      // 睡眠不足/发烧/喝酒/服药/其他：这些天的体温不参与 3 over 6 判定
      const disturbance = day.disturbance
      const hasDisturbance =
        !!disturbance &&
        ['sleepless', 'fever', 'alcohol', 'medication', 'other'].some(
          (key) => disturbance[key] === true
        )
      if (hasDisturbance) disturbanceCount += 1

      if (!day.temperature || day.temperature.exclude) return
      if (hasDisturbance) return
      usableTemperatures.push(day)
    })

    // getTemperatureDaysSortedByDate 是最新在前，3 over 6 需要从旧到新
    const temperatures = usableTemperatures.reverse()
    if (temperatures.length < 7) return { shift: null, disturbanceCount }

    const values = temperatures.map((day) => day.temperature.value)
    const shift = detectTemperatureShift(values)
    if (!shift) return { shift: null, disturbanceCount }

    return {
      shift: {
        ...shift,
        cycleDay: dayNumber(temperatures[shift.shiftIndex].date),
      },
      disturbanceCount,
    }
  }

  function navigateToCycleDayView() {
    setDate(todayDateString)
    navigate('CycleDay')
  }

  const isFertilityTrackingEnabled = fertilityTrackingObservable.value
  const todayDateString = useToday()
  // 整个页面只建一次 cycleModule，避免每条计算各建一套闭包
  const cycle = cycleModule()
  const cycleDayNumber = cycle.getCycleDayNumber(todayDateString)
  // getCycleDayNumber 超过 99 天（maxCycleLength）会返回 null，以前和「一条记录都没有」
  // 共用同一个空态，于是「上次经期是 120 天前」的用户会看到「还没有记录 /
  // 先记下这次月经开始的那天」，以为数据丢了
  const lastCycleStartDate = (getCycleStartsSortedByDate()[0] || {}).date
  const daysSinceLastCycleStart = lastCycleStartDate
    ? LocalDate.parse(lastCycleStartDate).until(
        LocalDate.parse(todayDateString),
        ChronoUnit.DAYS
      )
    : null
  const isLongGapWithoutCycleDay =
    !cycleDayNumber && daysSinceLastCycleStart !== null
  const pregnancy = pregnancyObservable.value
  // 怀孕期间没有月经周期：周期数字、经期预测、受孕概率都不该再出现，
  // 以前这页在孕期会同时显示「周期第 42 天」和「下次月经 5 天后」。
  const pregnancyEnabled = !!(pregnancy && pregnancy.enabled)
  const isPregnancyMode = pregnancyEnabled
  // 日期坏了（导入的设置、旧版本留下的值）也当作没填：
  // 否则孕周卡片和补填提示会一起消失，页面上什么都不说
  const pregnancyNeedsLmp = isPregnancyMode && !parseLmpDate(pregnancy.lmp)
  // getFertilityStatusForDay 在没有症状数据时返回 undefined，
  // 直接解构会抛 TypeError 把首页整个打崩，这里必须兜底成空对象
  const fertilityStatus =
    isFertilityTrackingEnabled && getFertilityStatusForDay(todayDateString)
  const { status, phase, statusText } = fertilityStatus || {}
  // 开了生育力追踪却没有任何症状数据：不显示判定，但要告诉用户去哪补
  const needsFertilitySymptoms =
    isFertilityTrackingEnabled && !fertilityStatus && !pregnancyEnabled
  const isPeriodPredictionEnabled = periodPredictionObservable.value
  const predictionWindows = cycle.getPredictionWindows()
  // 长间隔（>maxCycleLength）时预测窗口全在过去：不念那个早已过去的日期，
  // 直接说该怎么把预测救回来
  const prediction =
    hasOnlyPastPredictions(predictionWindows, todayDateString) &&
    !cycleDayNumber
      ? t('labels.home.longGapPrediction')
      : determinePredictionText(predictionWindows, t)

  const allCycleLengths = cycle.getAllCycleLengths()
  const recentCycleLengths = allCycleLengths.slice(0, 6)
  const hasCycleStats = recentCycleLengths.length > 1
  // 排卵日、易孕窗、受孕概率与「图表」页共用同一套口径，
  // 之前首页按预测周期长度、图表按均值各算一套，标出的日子对不上
  const fertilityEstimate = hasCycleStats
    ? getFertilityEstimate(allCycleLengths)
    : null
  const cycleStats = fertilityEstimate ? fertilityEstimate.stats : null
  const ovulationCycleDay = fertilityEstimate
    ? fertilityEstimate.ovulationCycleDay
    : null
  const ovulationSd = fertilityEstimate
    ? fertilityEstimate.ovulationSd
    : DEFAULT_OVULATION_SD
  const conceptionProbability =
    isFertilityTrackingEnabled && cycleDayNumber && fertilityEstimate
      ? getConceptionProbability({
          cycleDay: cycleDayNumber,
          ovulationCycleDay,
          ovulationSd,
        })
      : 0
  const probabilityPercent = Math.round(conceptionProbability * 100)
  const mode = trackingModeObservable.value || 'track'

  // 避孕判定看「今天离估算排卵日多远」，而不是「单日受孕概率 > 5%」：
  // 精子最多存活 5 天、卵子排卵后约 1 天失活，
  // 所以排卵前 5 天到排卵后 1 天都按高风险处理，其余日子才叫低风险。
  const daysToOvulation =
    isFertilityTrackingEnabled && cycleDayNumber && ovulationCycleDay
      ? ovulationCycleDay - cycleDayNumber
      : null
  const isAvoidHighRisk =
    daysToOvulation !== null && isAvoidOffsetInWindow(daysToOvulation)
  // 避孕参考模式下「算不出来」也必须说话：以前卡片整块不渲染，
  // 用户只看到顶栏写着「避孕参考」，今天高风险还是低风险一个字都没有
  const avoidUnavailableReason =
    mode === 'avoid' && !isPregnancyMode && daysToOvulation === null
      ? isFertilityTrackingEnabled
        ? 'noCycleData'
        : 'trackingOff'
      : null

  // 怀孕模式：孕周 = (今天 - 末次月经第一天) / 7，预产期 = 末次月经 + 280 天
  // 孕周 / 预产期：逻辑在 helpers/home.js，可单独测试
  const pregnancyInfo = (() => {
    const info = getPregnancyInfo(pregnancy, LocalDate.now().toEpochDay())
    if (!info) return null
    // 过了预产期不该整张卡消失，而是继续显示「已超过预产期 N 天」
    return {
      ...info,
      due: humanizeDate(info.dueDate),
      lmp: humanizeDate(pregnancy.lmp),
    }
  })()

  // 周期异常提示：以「你自己的中位数」为基线，
  // 只有本次比平时偏离 14 天以上才算突变，否则长周期的人会天天报警
  const abnormalReasons = (() => {
    if (!cycleStats || recentCycleLengths.length < 3) return []
    const reasons = []
    const personalMedian = cycleStats.median
    const latestCycleLength = recentCycleLengths[0]
    // 文案里必须给出「和谁比」：只写「>35 天 / <21 天」会和判定规则打架——
    // 判定是「偏离你自己的中位数 14 天」，中位数 18 天的人 33 天就会触发，
    // 屏幕上却写着「>35 天」
    if (personalMedian && latestCycleLength <= personalMedian - 14) {
      reasons.push(
        t('labels.home.cycleAbnormalReasonShort', {
          days: latestCycleLength,
          median: personalMedian,
        })
      )
    }
    if (personalMedian && latestCycleLength >= personalMedian + 14) {
      reasons.push(
        t('labels.home.cycleAbnormalReasonLong', {
          days: latestCycleLength,
          median: personalMedian,
        })
      )
    }
    if (cycleStats.stdDeviation !== null && cycleStats.stdDeviation > 7) {
      reasons.push(
        t('labels.home.cycleAbnormalReasonIrregular', {
          sd: cycleStats.stdDeviation,
        })
      )
    }
    // 经期过长是比周期波动更该提示的一项。
    // 必须用「已走完的经期」：进行中周期的天数每天都在涨，
    // 经期第 8 天本来还正常，直接报警会吓人；统计页也用同一口径
    const latestBleedingLength = isPeriodPredictionEnabled
      ? getLatestCompletedBleedingLength(cycle.getStats())
      : null
    if (latestBleedingLength > 7) {
      reasons.push(
        t('labels.home.cycleAbnormalReasonBleeding', {
          days: latestBleedingLength,
        })
      )
    }
    return reasons
  })()

  // 备孕模式：最可能受孕的几天，与图表淡红底、受孕概率同一套算法
  const peakDays = (() => {
    if (isPregnancyMode || mode !== 'conceive' || !fertilityEstimate) {
      return null
    }
    return `${fertilityEstimate.start}–${fertilityEstimate.end}`
  })()

  const isTemperatureTrackingEnabled =
    temperatureTrackingCategoryObservable.value
  // 体温相关的扫描只在开启体温追踪时才有意义
  const temperatureInsights = isTemperatureTrackingEnabled
    ? getTemperatureInsightsForCurrentCycle(cycle)
    : { shift: null, disturbanceCount: 0 }
  const temperatureShift = temperatureInsights.shift
  const disturbanceCount = temperatureInsights.disturbanceCount

  const modeText =
    mode === 'avoid'
      ? t('labels.home.modeAvoid')
      : mode === 'conceive'
      ? t('labels.home.modeConceive')
      : t('labels.home.modeTrack')

  const summaryRows = []
  if (isPeriodPredictionEnabled && !isPregnancyMode) {
    summaryRows.push({ key: 'prediction', text: prediction })
  }
  if (mode === 'conceive' && peakDays) {
    summaryRows.push({
      key: 'peak',
      text: t('labels.home.peakDays', { days: peakDays }),
    })
  }
  if (temperatureShift) {
    summaryRows.push({
      key: 'nfp',
      text: t('labels.home.nfpRiseConfirmed', {
        day: temperatureShift.cycleDay,
        coverline: temperatureShift.coverline.toFixed(2),
      }),
    })
  }
  if (hasCycleStats) {
    summaryRows.push({
      key: 'stats',
      text: t('labels.home.cycleStats', {
        mean: Math.round(cycleStats.mean),
        sd: cycleStats.stdDeviation === null ? '-' : cycleStats.stdDeviation,
        count: recentCycleLengths.length,
      }),
    })
  }
  if (disturbanceCount > 0) {
    summaryRows.push({
      key: 'disturbance',
      text: t('labels.home.disturbanceExcluded', { count: disturbanceCount }),
    })
  }
  // 未来 7 天（以及 3 天）来潮概率：这里只留一行。
  // 以前「预测」块里还有一行同义的「未来 N 天来潮概率」，
  // 两行数字一样却各自算一遍，看着像两个不同的结论
  const startProbabilityRow = (() => {
    if (!isPeriodPredictionEnabled || !cycleDayNumber) return null
    // 避孕参考模式承诺「只给保守提示，不给概率」：
    // 从前只拦了预测块那一行，这一行照旧显示百分比，
    // 等于把「几天内不会来」的安全期判断又还给了用户
    if (mode === 'avoid' || isPregnancyMode) return null
    const within3 = cycle.getProbabilityOfStartWithin(3)
    const within7 = cycle.getProbabilityOfStartWithin(7)
    if (within3 === null || within7 === null) return null
    return {
      key: 'startProbability',
      text: t('labels.home.startProbability', {
        days: 7,
        percent: Math.round(within7 * 100),
        percent3: Math.round(within3 * 100),
      }),
    }
  })()
  if (startProbabilityRow) summaryRows.push(startProbabilityRow)

  if (abnormalReasons.length > 0) {
    summaryRows.push({
      key: 'abnormal',
      text: t('labels.home.cycleAbnormal', {
        reasons: abnormalReasons.join('；'),
      }),
      warning: true,
    })
  }

  return (
    <ScrollView
      contentContainerStyle={styles.contentContainer}
      style={styles.container}
    >
      <View style={styles.dateRow}>
        <AppText style={styles.dateLine}>{todayToFullDate()}</AppText>
        <AppText style={styles.modeTag}>{modeText}</AppText>
      </View>

      {pregnancyInfo && (
        <View style={styles.card}>
          <AppText style={styles.cardLabel}>
            {t('labels.home.pregnancyWeek', {
              week: pregnancyInfo.week,
              days: pregnancyInfo.days,
            })}
          </AppText>
          <AppText style={styles.cardBody}>
            {t('labels.home.pregnancyDue', {
              date: pregnancyInfo.due,
              lmp: pregnancyInfo.lmp,
            })}
          </AppText>
          {pregnancyInfo.isOverdue && (
            <AppText style={[styles.cardHint, styles.cardWarning]}>
              {t('labels.home.pregnancyOverdue', {
                days: pregnancyInfo.overdueDays,
              })}
            </AppText>
          )}
          <AppText style={styles.cardHint}>
            {t('labels.home.pregnancyHelp')}
          </AppText>
        </View>
      )}

      {pregnancyNeedsLmp && (
        <View style={styles.card}>
          <AppText style={styles.cardLabel}>
            {t('labels.home.pregnancyNeedsLmpTitle')}
          </AppText>
          <AppText style={styles.cardBody}>
            {t('labels.home.pregnancyNeedsLmp')}
          </AppText>
        </View>
      )}

      {!isPregnancyMode && (
        <View style={[styles.card, styles.hero]}>
          <AppText style={styles.cardLabel}>
            {t('labels.home.cycleDayLabel')}
          </AppText>
          {cycleDayNumber ? (
            <View style={styles.heroNumberRow}>
              <AppText maxFontSizeMultiplier={1.3} style={styles.heroNumber}>
                {cycleDayNumber}
              </AppText>
              <AppText style={styles.heroUnit}>
                {t('labels.home.dayUnit')}
              </AppText>
            </View>
          ) : isLongGapWithoutCycleDay ? (
            <>
              <AppText style={styles.heroEmptyTitle}>
                {t('labels.home.longGapTitle', {
                  days: daysSinceLastCycleStart,
                })}
              </AppText>
              <AppText style={styles.heroEmptyText}>
                {t('labels.home.longGapText')}
              </AppText>
            </>
          ) : (
            <>
              <AppText style={styles.heroEmptyTitle}>
                {t('labels.home.emptyTitle')}
              </AppText>
              <AppText style={styles.heroEmptyText}>
                {t('labels.home.emptyText')}
              </AppText>
            </>
          )}

          {isFertilityTrackingEnabled && phase && (
            <View style={styles.chip}>
              <View
                style={[styles.chipDot, phase === 2 && styles.chipDotFertile]}
              />
              <AppText style={styles.chipText}>
                {t('labels.home.cyclePhaseText', { phase, status })}
              </AppText>
            </View>
          )}
        </View>
      )}

      {mode === 'conceive' &&
        !isPregnancyMode &&
        isFertilityTrackingEnabled &&
        probabilityPercent > 0 && (
          <View style={styles.card}>
            <AppText style={styles.cardLabel}>
              {t('labels.home.probabilityLabel')}
            </AppText>
            <View style={styles.probRow}>
              <AppText style={styles.probNumber}>{probabilityPercent}</AppText>
              <AppText style={styles.probSign}>%</AppText>
            </View>
            <View
              accessibilityRole="progressbar"
              accessibilityLabel={t('labels.home.probabilityLabel')}
              accessibilityValue={{ min: 0, max: 100, now: probabilityPercent }}
              style={styles.barTrack}
            >
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${Math.min(
                      100,
                      (conceptionProbability / MAX_DAY_CONCEPTION_PROBABILITY) *
                        100
                    )}%`,
                  },
                ]}
              />
            </View>
            <AppText style={styles.cardHint}>
              {t('labels.home.probabilityNote')}
            </AppText>
          </View>
        )}

      {mode === 'avoid' &&
        !isPregnancyMode &&
        isFertilityTrackingEnabled &&
        daysToOvulation !== null && (
          <View style={styles.card}>
            <AppText style={styles.cardLabel}>
              {t('labels.home.avoidTodayTitle')}
            </AppText>
            {/* 判定看的是「离排卵日几天」这个窗口，不是单日受孕概率。
                以前同一张卡里既画单日概率条又写高风险：
                排卵后第 3 天概率只剩 1%，结论却仍是「高风险」，自相矛盾。
                所以这里只画窗口位置，不出现百分比。 */}
            <View
              style={styles.windowRow}
              accessibilityRole="image"
              accessibilityLabel={
                isAvoidHighRisk
                  ? t('labels.home.avoidTodayHigh')
                  : t('labels.home.avoidTodayLow')
              }
            >
              {AVOID_WINDOW_OFFSETS.map((offset) => {
                const isToday = offset === daysToOvulation
                return (
                  <View
                    key={offset}
                    style={[
                      styles.windowCell,
                      isAvoidOffsetInWindow(offset) && styles.windowCellActive,
                      isToday && styles.windowCellToday,
                    ]}
                  />
                )
              })}
            </View>
            <AppText style={styles.windowLegend}>
              {t('labels.home.avoidWindowLegend')}
            </AppText>
            <AppText style={styles.windowText}>
              {daysToOvulation > 0
                ? t('labels.home.avoidWindowBefore', { days: daysToOvulation })
                : daysToOvulation === 0
                ? t('labels.home.avoidWindowToday')
                : t('labels.home.avoidWindowAfter', {
                    days: Math.abs(daysToOvulation),
                  })}
            </AppText>
            <AppText
              style={[styles.cardHint, isAvoidHighRisk && styles.cardWarning]}
            >
              {isAvoidHighRisk
                ? t('labels.home.avoidTodayHigh')
                : t('labels.home.avoidTodayLow')}
            </AppText>
            <AppText style={styles.cardHint}>
              {t('labels.home.avoidNotice')}
            </AppText>
          </View>
        )}

      {avoidUnavailableReason && (
        <View style={styles.card}>
          <AppText style={styles.cardLabel}>
            {avoidUnavailableReason === 'trackingOff'
              ? t('labels.home.avoidUnavailableTrackingTitle')
              : t('labels.home.avoidUnavailableDataTitle')}
          </AppText>
          <AppText style={styles.cardBody}>
            {avoidUnavailableReason === 'trackingOff'
              ? t('labels.home.avoidUnavailableTrackingText')
              : t('labels.home.avoidUnavailableDataText')}
          </AppText>
          <AppText style={[styles.cardHint, styles.cardWarning]}>
            {t('labels.home.avoidUnavailableNotice')}
          </AppText>
        </View>
      )}

      {needsFertilitySymptoms && (
        <View style={styles.card}>
          <AppText style={styles.cardLabel}>
            {t('labels.home.fertilityNeedsSymptomsTitle')}
          </AppText>
          <AppText style={styles.cardBody}>
            {t('labels.home.fertilityNeedsSymptoms')}
          </AppText>
        </View>
      )}

      {summaryRows.length > 0 && (
        <View style={styles.card}>
          <AppText style={styles.cardLabel}>
            {t('labels.home.summaryTitle')}
          </AppText>
          {summaryRows.map((row) => (
            <View key={row.key} style={styles.row}>
              <View
                style={[styles.rowDot, row.warning && styles.rowDotWarning]}
              />
              <AppText
                style={[styles.rowText, row.warning && styles.rowTextWarning]}
              >
                {row.text}
              </AppText>
            </View>
          ))}
        </View>
      )}

      {/* 两个入口合成一张卡：以前是两张独立的卡，首页一屏最多七块内容 */}
      <View style={styles.actionsCard}>
        <TouchableOpacity
          accessibilityLabel={t('labels.quickRecord.title')}
          accessibilityRole="button"
          onPress={() => navigate('QuickRecord')}
          style={styles.action}
        >
          <View style={styles.actionTextBlock}>
            <AppText style={styles.actionTitle}>
              {t('labels.quickRecord.title')}
            </AppText>
            <AppText style={styles.actionHint}>
              {t('labels.quickRecord.hint')}
            </AppText>
          </View>
          <AppText style={styles.chevron}>›</AppText>
        </TouchableOpacity>
        <View style={styles.actionDivider} />
        <TouchableOpacity
          accessibilityLabel={t('labels.home.temperatureGuide')}
          accessibilityRole="button"
          onPress={() => navigate('TemperatureGuide')}
          style={styles.action}
        >
          <View style={styles.actionTextBlock}>
            <AppText style={styles.actionTitle}>
              {t('labels.home.temperatureGuide')}
            </AppText>
          </View>
          <AppText style={styles.chevron}>›</AppText>
        </TouchableOpacity>
      </View>

      <Button
        onPress={navigateToCycleDayView}
        size="large"
        style={styles.primaryButton}
      >
        {t('labels.home.addDataForToday')}
      </Button>

      {/* 阶段说明只留一段：以前 statusText 与 phaseHelp 各渲染一行，
          开着生育力追踪时同一块地方出现两句几乎同义的话 */}
      {phase && (
        <AppText style={styles.phaseHelp}>
          {isFertilityTrackingEnabled
            ? `${statusText}\n${t('labels.home.phaseHelp')}`
            : statusText}
        </AppText>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  action: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.small + 4,
  },
  actionDivider: {
    backgroundColor: Colors.border,
    height: StyleSheet.hairlineWidth,
  },
  actionHint: {
    color: Colors.inkFaint,
    fontSize: Sizes.small,
    marginTop: Spacing.xxs,
  },
  actionTextBlock: {
    flex: 1,
  },
  actionsCard: {
    ...Containers.card,
    marginTop: Spacing.base,
  },
  actionTitle: {
    color: Colors.ink,
    ...Fonts.bold,
    fontSize: Sizes.base + 1,
  },
  barFill: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.pill,
    height: 8,
  },
  barTrack: {
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.pill,
    height: 8,
    marginTop: Spacing.small,
    overflow: 'hidden',
    width: '100%',
  },
  card: {
    ...Containers.card,
    marginTop: Spacing.base,
  },
  cardBody: {
    color: Colors.inkSoft,
    fontSize: Sizes.base,
    lineHeight: Sizes.base + 7,
    marginTop: Spacing.tiny,
  },
  cardHint: {
    color: Colors.inkFaint,
    fontSize: Sizes.footnote + 1,
    lineHeight: Sizes.footnote + 8,
    marginTop: Spacing.small,
  },
  cardWarning: {
    color: Colors.orangeText,
  },
  windowText: {
    color: Colors.inkSoft,
    fontSize: Sizes.base,
    marginTop: Spacing.small,
  },
  cardLabel: {
    color: Colors.inkFaint,
    ...Fonts.bold,
    fontSize: Sizes.footnote + 1,
    letterSpacing: 1,
  },
  chevron: {
    color: Colors.inkFaint,
    fontSize: Sizes.subtitle,
    marginLeft: Spacing.small,
  },
  chip: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: Spacing.base,
    paddingHorizontal: Spacing.small + 2,
    paddingVertical: Spacing.xs,
  },
  chipDot: {
    backgroundColor: Colors.turquoiseDark,
    borderRadius: Radius.xs,
    height: 8,
    marginRight: Spacing.xs,
    width: 8,
  },
  chipDotFertile: {
    backgroundColor: Colors.accent,
  },
  chipText: {
    color: Colors.inkSoft,
    fontSize: Sizes.small,
  },
  container: {
    backgroundColor: Colors.background,
    flex: 1,
  },
  contentContainer: {
    paddingBottom: Spacing.large,
    paddingHorizontal: Spacing.large - 2,
    paddingTop: 0,
  },
  dateLine: {
    color: Colors.inkFaint,
    fontSize: Sizes.small,
    letterSpacing: 0.4,
    marginTop: Spacing.tiny,
  },
  hero: {
    paddingBottom: Spacing.large,
    paddingTop: Spacing.base,
  },
  heroEmptyText: {
    color: Colors.inkSoft,
    fontSize: Sizes.base,
    lineHeight: Sizes.base + 7,
    marginTop: Spacing.small,
  },
  heroEmptyTitle: {
    color: Colors.ink,
    ...Fonts.bold,
    fontSize: Sizes.subtitle,
    marginTop: Spacing.tiny,
  },
  heroNumber: {
    color: Colors.ink,
    ...Fonts.bold,
    fontSize: Sizes.display,
    letterSpacing: -2,
    // 不写死行高：字号会跟着系统字体设置放大，写死 60 时 1.5 倍字号是 78，
    // 安卓会把上下笔画切掉。让行高按字体度量走，配合 1.3 倍上限
  },
  heroNumberRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    marginTop: -4,
  },
  heroUnit: {
    color: Colors.inkSoft,
    fontSize: Sizes.base,
    marginBottom: Spacing.small,
    marginLeft: Spacing.xs,
  },
  dateRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modeTag: {
    color: Colors.inkFaint,
    fontSize: Sizes.footnote,
  },
  phaseHelp: {
    color: Colors.inkFaint,
    fontSize: Sizes.footnote + 1,
    lineHeight: Sizes.footnote + 8,
    marginTop: Spacing.base,
  },
  primaryButton: {
    borderRadius: Radius.lg,
    height: 54,
    marginTop: Spacing.large,
    width: '100%',
  },
  probNumber: {
    color: Colors.ink,
    ...Fonts.bold,
    fontSize: Sizes.huge + 6,
    letterSpacing: -1,
  },
  probRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    marginTop: Spacing.xxs,
  },
  probSign: {
    color: Colors.accentDark,
    ...Fonts.bold,
    fontSize: Sizes.subtitle,
    marginBottom: Spacing.xs,
    marginLeft: Spacing.xxs,
  },
  row: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    marginTop: Spacing.small,
  },
  rowDot: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.xs,
    height: 6,
    marginRight: Spacing.small - 2,
    marginTop: Spacing.sm,
    width: 6,
  },
  rowDotWarning: {
    backgroundColor: Colors.orange,
  },
  rowText: {
    color: Colors.inkSoft,
    flex: 1,
    fontSize: Sizes.small + 1,
    lineHeight: Sizes.small + 9,
  },
  rowTextWarning: {
    color: Colors.orangeText,
  },
  windowRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  windowCell: {
    backgroundColor: Colors.border,
    borderRadius: Radius.xs,
    flex: 1,
    height: Spacing.xs,
  },
  windowCellActive: {
    backgroundColor: Colors.orange,
    opacity: 0.5,
  },
  windowCellToday: {
    backgroundColor: Colors.accent,
    opacity: 1,
  },
  windowLegend: {
    color: Colors.inkFaint,
    fontSize: Sizes.footnote,
    marginTop: Spacing.xs,
  },
})

Home.propTypes = {
  navigate: PropTypes.func,
  setDate: PropTypes.func,
}

export default Home
