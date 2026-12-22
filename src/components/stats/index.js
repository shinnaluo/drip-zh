import React, { useMemo, useState } from 'react'
import { ImageBackground, StyleSheet, ScrollView, View } from 'react-native'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'

import { BOTTOM_BAR_INSET } from '../common/bottom-bar-inset'
import { AppText } from '../common/app-text'
import { describeStandardDeviation } from '../helpers/standard-deviation'
import Button from '../common/button'
import Footnote from '../common/footnote'
import StatsOverview from './stats-overview'
import PeriodDetailsModal from './period-details-modal'
import CycleLengthChart from './cycle-length-chart'
import ShareSummary from './share-summary'

import cycleModule from '../../lib/cycle'
import { hasRecordedSymptom } from '../../lib/empty-cycle-day'
import { getCycleDaysSortedByDate, getDbVersion } from '../../db'
import {
  getCycleLengthStats as getCycleInfo,
  isIrregularCycleLength,
  IRREGULAR_CYCLE_MIN_DAYS,
  IRREGULAR_CYCLE_MAX_DAYS,
} from '../../lib/cycle-length'
import { formatDecimal } from '../helpers/cycle-day'

import { Containers, Sizes, Spacing, Typography } from '../../styles'
import { useToday } from '../../common/use-today'

const image = require('../../assets/images/cycle-icon.png')

const Stats = ({ navigate }) => {
  const { t } = useTranslation(null, { keyPrefix: 'stats' })

  // 这一页要扫整库（周期长度、周期起点、每天的记录），以前每次渲染都重跑一遍：
  // 点一下「查看周期详情」这种纯 state 变化都会再扫一次库。
  // 现在和日历页、图表页统一，按库版本记忆化。
  const dbVersion = getDbVersion()
  // 「记录天数」要排除今天之后的日子，跨日边界得跟着变
  const todayString = useToday()
  const data = useMemo(() => {
    const cycle = cycleModule()
    const cycleLengths = cycle.getAllCycleLengths()
    const numberOfCycles = cycleLengths.length
    const hasData = numberOfCycles > 0
    const cycleData = hasData
      ? getCycleInfo(cycleLengths)
      : { minimum: '—', maximum: '—', stdDeviation: '—' }

    // 不要就地改 cycleData：它是 lib/cycle 返回的对象，
    // 把 number 改成 string 会让后面所有继续用它的计算悄悄变成字符串拼接
    const meanCycleLength = cycleData.mean
      ? formatDecimal(cycleData.mean, 1)
      : cycleData.mean

    // 经期天数与记录量：原来统计页只有周期长度，和「记录经期 + 房事」的用法对不上。
    // 第一项是「正在进行的这个周期」，它的经期天数还没走完，
    // 拿去当「上次经期」会显示成 2 天这种明显不对的数，所以只用已结束的周期。
    const cycleStarts = hasData ? cycle.getStats() : []
    // 只保留「已结束的周期」：cycleStarts[0] 是正在进行中的这一轮，
    // 从前在只记过 1 个周期时把整个数组留着，于是「上次经期」显示的是
    // 正在进行中的、还没走完的天数（第 2 天就写 2 天）
    const completedCycles = cycleStarts.slice(1)
    const bleedingLengths = completedCycles
      .map((item) => item.bleedingLength)
      .filter((length) => typeof length === 'number' && length > 0)
    const averageBleeding = bleedingLengths.length
      ? Math.round(
          (bleedingLengths.reduce((sum, length) => sum + length, 0) /
            bleedingLengths.length) *
            10
        ) / 10
      : null
    const latestBleeding = bleedingLengths.length ? bleedingLengths[0] : null
    // 趋势图直接复用 cycleLengths：它已经是「已结束且长度合理」的周期，
    // 和上面的「已完成周期」是同一份数据（之前两者各算一套，数字会打架）
    const allCycleDays = hasData ? getCycleDaysSortedByDate() : []
    // 未来日允许写备注（提前记下要问医生的事），但那不是「记录过的一天」，
    // 算进记录天数会让统计页凭空多一天
    const today = todayString
    const recordedCycleDays = allCycleDays.filter(
      (day) => day.date <= today && hasRecordedSymptom(day)
    )
    const sexDays = recordedCycleDays.filter((day) => day.sex != null).length
    const recordedDays = recordedCycleDays.length

    // 分享摘要用的原始值：全部是这一页已经在算的数，不额外查库
    const sortedLengths = [...cycleLengths].sort((a, b) => a - b)
    const summary = {
      date: today,
      count: numberOfCycles,
      first: cycleStarts.length ? cycleStarts[cycleStarts.length - 1].date : '',
      min: sortedLengths.length ? sortedLengths[0] : null,
      max: sortedLengths.length
        ? sortedLengths[sortedLengths.length - 1]
        : null,
      mean: cycleData.mean ? formatDecimal(cycleData.mean, 1) : null,
      irregular: cycleLengths.filter(isIrregularCycleLength).length,
      irregularMin: IRREGULAR_CYCLE_MIN_DAYS,
      irregularMax: IRREGULAR_CYCLE_MAX_DAYS,
      bleedingAverage: averageBleeding,
      bleedingLatest: latestBleeding,
      recordedDays,
    }

    return {
      hasData,
      cycleLengths,
      numberOfCycles,
      cycleData,
      meanCycleLength,
      averageBleeding,
      latestBleeding,
      sexDays,
      recordedDays,
      summary,
    }
    // dbVersion 只用来让缓存在数据变化时失效，不需要在函数体里读
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbVersion, todayString])

  const {
    hasData,
    cycleLengths,
    numberOfCycles,
    cycleData,
    meanCycleLength,
    averageBleeding,
    latestBleeding,
    sexDays,
    recordedDays,
    summary,
  } = data

  const standardDeviation = describeStandardDeviation(
    cycleData.stdDeviation,
    formatDecimal
  )
  const statsData = [
    { value: cycleData.minimum, label: t('overview.min') },
    { value: cycleData.maximum, label: t('overview.max') },
    {
      value: standardDeviation.value,
      valuePrefix: standardDeviation.valuePrefix,
      label: t('overview.standardDeviation'),
      hasAsterisk: true,
    },
    { value: numberOfCycles, label: t('overview.completedCycles') },
  ]

  return (
    <View style={styles.pageContainer}>
      <ScrollView contentContainerStyle={styles.overviewContainer}>
        <AppText style={hasData ? styles.titleWithoutMargin : styles.title}>
          {t('intro')}
        </AppText>
        {hasData ? (
          <StatsContent
            cycleLengths={cycleLengths}
            mean={meanCycleLength}
            data={statsData}
            summary={summary}
            onSearchNotes={() => navigate('NoteSearch')}
            bodyData={[
              {
                value:
                  averageBleeding === null
                    ? '—'
                    : formatDecimal(averageBleeding, 1),
                label: t('bleeding.average'),
              },
              {
                value: latestBleeding === null ? '—' : latestBleeding,
                label: t('bleeding.last'),
              },
              { value: sexDays, label: t('sexDays') },
              { value: recordedDays, label: t('recordedDays') },
            ]}
          />
        ) : (
          <AppText>{t('noData')}</AppText>
        )}
      </ScrollView>
    </View>
  )
}

const StatsContent = ({
  cycleLengths,
  mean,
  data,
  bodyData,
  summary,
  onSearchNotes,
}) => {
  const [isPeriodDetailsModalOpen, setIsPeriodDetailsModalOpen] =
    useState(false)
  const { t } = useTranslation(null, { keyPrefix: 'stats' })

  return (
    <>
      <View style={styles.container}>
        <View style={styles.columnLeft}>
          <ImageBackground
            source={image}
            imageStyle={styles.image}
            style={styles.imageContainter}
          >
            <AppText
              numberOfLines={1}
              ellipsizeMode="clip"
              style={styles.accentInkGiant}
            >
              {mean}
            </AppText>
            <AppText style={styles.accentInkHuge}>{t('overview.days')}</AppText>
          </ImageBackground>
          <AppText style={styles.accentOrange}>{t('overview.average')}</AppText>
        </View>
        <View style={styles.columnRight}>
          <StatsOverview data={data} />
        </View>
      </View>
      <View style={styles.bodyOverview}>
        <StatsOverview data={bodyData} />
      </View>
      <CycleLengthChart lengths={cycleLengths} />
      <Button block onPress={() => setIsPeriodDetailsModalOpen(true)}>
        {t('showStats.button')}
      </Button>
      <ShareSummary summary={summary} />
      {/* 备注搜索原来藏在「设置 → 数据管理」第三层，而备注是记录时随手写的东西，
          想看往往是刚从图表/统计里发现异常。这里给一个直达入口。 */}
      <Button block onPress={onSearchNotes} variant="secondary">
        {t('noteSearch.button')}
      </Button>
      {isPeriodDetailsModalOpen && (
        <PeriodDetailsModal
          onClose={() => setIsPeriodDetailsModalOpen(false)}
        />
      )}
      <Footnote>{t('footnote')}</Footnote>
    </>
  )
}

StatsContent.propTypes = {
  onSearchNotes: PropTypes.func.isRequired,
  summary: PropTypes.object.isRequired,
  bodyData: PropTypes.array.isRequired,
  cycleLengths: PropTypes.array,
  mean: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  data: PropTypes.array.isRequired,
}

const column = {
  flexDirection: 'column',
}

const styles = StyleSheet.create({
  accentOrange: {
    ...Typography.accentOrange,
    fontSize: Sizes.small,
  },
  accentInkGiant: {
    ...Typography.accentInkGiant,
    marginTop: Spacing.base * -2,
  },
  accentInkHuge: {
    ...Typography.accentInkHuge,
    marginTop: Spacing.base * -1,
  },
  bodyOverview: {
    marginTop: Spacing.base,
    paddingHorizontal: Spacing.base,
  },
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  columnLeft: {
    ...column,
    flex: 3,
  },
  columnRight: {
    ...column,
    flex: 5,
    paddingTop: Spacing.small,
  },
  image: {
    resizeMode: 'contain',
  },
  imageContainter: {
    paddingTop: Spacing.large * 2.5,
    marginBottom: Spacing.large,
  },
  overviewContainer: {
    paddingBottom: BOTTOM_BAR_INSET,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
  },
  pageContainer: {
    ...Containers.pageContainer,
  },
  title: {
    ...Typography.title,
  },
  titleWithoutMargin: {
    ...Typography.titleWithoutMargin,
  },
})
Stats.propTypes = {
  navigate: PropTypes.func.isRequired,
}

export default Stats
