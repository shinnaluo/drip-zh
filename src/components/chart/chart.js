import React, { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { PixelRatio, StyleSheet, View, useWindowDimensions } from 'react-native'

import { useSafeAreaInsets } from 'react-native-safe-area-context'

import AppPage from '../common/app-page'

import DayColumn from './day-column'
import HorizontalGrid from './horizontal-grid'
import MainGrid from './main-grid'
import NoData from './no-data'
import NoTemperature from './no-temperature'
import Tutorial from './tutorial'
import YAxis from './y-axis'

import { getDbVersion, getSymptomsWithData } from '../../db'
import {
  getChartFlag,
  setChartFlag,
  temperatureTrackingCategoryObservable,
  fertilityTrackingObservable,
  pregnancyObservable,
} from '../../local-storage'
import { makeColumnInfo, normalizeToScale } from '../helpers/chart'
import { hasDrawableChartRows } from '../helpers/chart-rows'
import { isSymptomToggleOn } from '../helpers/symptom-toggles'

import { useToday } from '../../common/use-today'
import { getCycleStatusForDay } from '../../lib/sympto-adapter'
import cycleModule from '../../lib/cycle'
import { getFertilityEstimate } from '../../lib/conception-probability'

import {
  CHART_COLUMN_WIDTH,
  CHART_GRID_LINE_HORIZONTAL_WIDTH,
  CHART_SYMPTOM_HEIGHT_RATIO,
  CHART_X_AXIS_HEIGHT_RATIO,
  HEADER_HEIGHT,
  getBottomMenuHeight,
} from '../../config'
import { Colors, Spacing } from '../../styles'

const CycleChart = ({ navigate, setDate }) => {
  const [shouldShowHint, setShouldShowHint] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function checkShouldShowHint() {
      const flag = await getChartFlag()
      if (isMounted) {
        setShouldShowHint(flag === 'true')
      }
    }

    checkShouldShowHint()

    return () => {
      isMounted = false
    }
  }, [])

  const hideHint = () => {
    setShouldShowHint(false)
    setChartFlag()
  }

  // 依赖库版本：以前写死 []，页面停留期间数据变了图表也不刷新
  const dbVersion = getDbVersion()
  // 覆盖线按「今天」所在周期的状态算，跨日要重算
  const todayString = useToday()
  // 孕期不画易孕窗口与覆盖线：首页已经把受孕/月经信息收起来了，
  // 图表还涂着一片淡红在暗示「这几天可能受孕」
  const isPregnant = !!pregnancyObservable.value?.enabled
  const chartSymptoms = useMemo(
    () => getSymptomsWithData(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dbVersion]
  )

  // LH 与干扰因素不占图表行（没有对应图标，且不是每日数值型症状）
  // 这一串派生结果以前每次渲染都重算：滚动、切深浅色、甚至父组件重渲一次，
  // 都要再走一遍全表查询与十来个 observable 判断
  const symptomRowSymptoms = useMemo(
    () =>
      chartSymptoms.filter(
        (symptom) =>
          symptom !== 'temperature' &&
          symptom !== 'lh' &&
          symptom !== 'disturbance'
      ),
    [chartSymptoms]
  )

  const symptomRowEnabledSymptoms = useMemo(
    () => symptomRowSymptoms.filter((symptom) => isSymptomToggleOn(symptom)),
    [symptomRowSymptoms]
  )

  const isTemperatureEnabled = temperatureTrackingCategoryObservable.value
  const shouldShowTemperatureColumn =
    isTemperatureEnabled && chartSymptoms.indexOf('temperature') > -1
  const shouldShowNoDataWarning =
    isTemperatureEnabled && chartSymptoms.indexOf('temperature') <= -1

  // 图表高度按「窗口高度 - 头部 - 悬浮底栏」算：写死 *0.7 时
  // 小屏会顶出屏幕、大屏又留一大截空白
  const { width, height } = useWindowDimensions()
  // 底栏高度跟着手势条走，不再用写死的 76 估
  const { bottom: bottomInset } = useSafeAreaInsets()
  const numberOfColumnsToRender = Math.round(width / CHART_COLUMN_WIDTH)

  const chartScreenHeight = Math.max(
    height - HEADER_HEIGHT - getBottomMenuHeight(bottomInset),
    260
  )
  const xAxisHeight = chartScreenHeight * CHART_X_AXIS_HEIGHT_RATIO
  const remainingHeight = chartScreenHeight - xAxisHeight
  const symptomHeight = PixelRatio.roundToNearestPixel(
    remainingHeight * CHART_SYMPTOM_HEIGHT_RATIO
  )
  const symptomRowHeight =
    PixelRatio.roundToNearestPixel(
      symptomRowEnabledSymptoms.length * symptomHeight
    ) + CHART_GRID_LINE_HORIZONTAL_WIDTH
  const columnHeight = remainingHeight - symptomRowHeight

  const chartHeight = shouldShowTemperatureColumn
    ? chartScreenHeight
    : symptomRowHeight + xAxisHeight

  // 覆盖线：3 over 6 规则算出的阈值温度，画成整幅的橙色虚线
  const coverline = useMemo(() => {
    if (isPregnant || !fertilityTrackingObservable.value) return null
    const status = getCycleStatusForDay(todayString)
    const temperatureShift = status && status.temperatureShift
    return temperatureShift && typeof temperatureShift.coverline === 'number'
      ? temperatureShift.coverline
      : null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbVersion, isPregnant, todayString])
  const coverlineY =
    coverline !== null && shouldShowTemperatureColumn
      ? normalizeToScale(coverline, columnHeight)
      : null

  // 预测易孕窗（排卵日前 3 天到排卵日后 1 天），用于给图表列加淡红底
  // 与首页峰值区间完全同一套算法，避免两个页面标出的易孕日不一致
  const fertileCycleDays = useMemo(() => {
    if (isPregnant) return null
    const estimate = getFertilityEstimate(cycleModule().getAllCycleLengths())
    if (!estimate) return null
    const set = new Set()
    for (let day = estimate.start; day <= estimate.end; day++) {
      if (day > 0) set.add(day)
    }
    return set
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbVersion, isPregnant])

  const columns = useMemo(
    () => makeColumnInfo(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dbVersion]
  )

  // 一次算完所有列的周期天数，避免每列各查一次库。
  // 这里曾经抄了 fertileCycleDays 当守卫：可它只在「周期够 3 个、能算易孕窗」时
  // 才有值，于是刚开始记录（1–2 个周期）或孕期时，横轴上的「第 N 天」整排消失，
  // 而首页明明还显示着本周期第几天。周期天数跟易孕窗没关系，各算各的。
  const cycleDayNumbers = useMemo(() => {
    const map = {}
    const { getCycleDayNumber } = cycleModule()
    columns.forEach((dateString) => {
      map[dateString] = getCycleDayNumber(dateString)
    })
    return map
  }, [columns])

  const renderColumn = useCallback(
    ({ item }) => {
      return (
        <DayColumn
          setDate={setDate}
          dateString={item}
          navigate={navigate}
          symptomHeight={symptomHeight}
          columnHeight={columnHeight}
          symptomRowSymptoms={symptomRowEnabledSymptoms}
          chartSymptoms={chartSymptoms}
          shouldShowTemperatureColumn={shouldShowTemperatureColumn}
          xAxisHeight={xAxisHeight}
          cycleDayNumber={cycleDayNumbers[item]}
          isFertileWindow={
            fertileCycleDays
              ? fertileCycleDays.has(cycleDayNumbers[item])
              : false
          }
        />
      )
    },
    [
      chartSymptoms,
      columnHeight,
      cycleDayNumbers,
      fertileCycleDays,
      navigate,
      setDate,
      shouldShowTemperatureColumn,
      symptomHeight,
      symptomRowEnabledSymptoms,
      xAxisHeight,
    ]
  )

  // 能画到图上的东西才算有数据：症状行（受记录项目开关影响）+ 体温列。
  // 以前只看 chartSymptoms 非空，于是「只记了干扰因素 / 排卵试纸」或
  // 「关了体温列但存过体温」的用户会看到一张只有坐标轴的空白图表
  const hasDrawableRows = hasDrawableChartRows({
    symptomRowCount: symptomRowEnabledSymptoms.length,
    showTemperatureColumn: shouldShowTemperatureColumn,
  })

  if (!hasDrawableRows) {
    return (
      <NoData
        navigate={navigate}
        variant={chartSymptoms.length > 0 ? 'nothingToPlot' : 'noData'}
      />
    )
  }

  return (
    <AppPage
      contentContainerStyle={styles.pageContainer}
      scrollViewStyle={styles.page}
    >
      <View style={styles.chartContainer}>
        {shouldShowHint && <Tutorial onClose={hideHint} />}
        {shouldShowNoDataWarning && <NoTemperature />}
        {!isTemperatureEnabled && <NoTemperature trackingOff />}
        <View style={styles.chartArea}>
          <YAxis
            height={columnHeight}
            symptomsToDisplay={symptomRowEnabledSymptoms}
            symptomsSectionHeight={symptomRowHeight}
            shouldShowTemperatureColumn={shouldShowTemperatureColumn}
            xAxisHeight={xAxisHeight}
          />
          <MainGrid
            data={columns}
            renderItem={renderColumn}
            initialNumToRender={numberOfColumnsToRender}
            contentContainerStyle={{ height: chartHeight }}
          />
          {shouldShowTemperatureColumn && (
            <HorizontalGrid height={columnHeight} />
          )}
          {coverlineY !== null && (
            <View
              pointerEvents="none"
              style={[styles.coverline, { top: coverlineY }]}
            />
          )}
        </View>
      </View>
    </AppPage>
  )
}

CycleChart.propTypes = {
  navigate: PropTypes.func,
  setDate: PropTypes.func,
}

const styles = StyleSheet.create({
  chartArea: {
    flexDirection: 'row',
  },
  chartContainer: {
    flexDirection: 'column',
  },
  coverline: {
    borderColor: Colors.orange,
    borderStyle: 'dashed',
    borderTopWidth: 1,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  page: {
    marginVertical: Spacing.small,
  },
  pageContainer: {
    paddingHorizontal: Spacing.base,
  },
})

export default CycleChart
