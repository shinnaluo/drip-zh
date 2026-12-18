import React from 'react'
import PropTypes from 'prop-types'
import { TouchableOpacity } from 'react-native'
import moment from 'moment'
import { useTranslation } from 'react-i18next'

import { getCycleDay } from '../../db'

import SymptomCell from './symptom-cell'
import TemperatureColumn from './temperature-column'
import CycleDayLabel from './cycle-day-label'
import { formatDateForShortText } from '../helpers/format-date'

import { LocalDate } from '@js-joda/core'

import {
  symptomColorMethods,
  getTemperatureProps,
  isSymptomDataComplete,
  nfpLines,
} from '../helpers/chart'

const DayColumn = ({
  dateString,
  chartSymptoms,
  columnHeight,
  setDate,
  navigate,
  shouldShowTemperatureColumn,
  symptomHeight,
  symptomRowSymptoms,
  xAxisHeight,
  isFertileWindow,
  cycleDayNumber,
}) => {
  const { t } = useTranslation()
  const momentDate = moment(dateString)
  const labelDate = formatDateForShortText(LocalDate.parse(dateString))
  const isWeekend = momentDate.day() === 0 || momentDate.day() === 6
  const cycleDayData = getCycleDay(dateString)
  let data = {}

  if (cycleDayData) {
    data = chartSymptoms.reduce((symptomDataToDisplay, symptom) => {
      const symptomData = cycleDayData[symptom]

      if (symptomData && symptom === 'temperature') {
        symptomDataToDisplay[symptom] = getTemperatureProps(
          symptomData,
          columnHeight,
          dateString
        )
      } else {
        if (symptomData && !symptomData.exclude) {
          // if symptomColorMethods entry doesn't exist for given symptom,
          // use 'default'
          const getSymptomColorIndex =
            symptomColorMethods[symptom] || symptomColorMethods.default

          symptomDataToDisplay[symptom] = getSymptomColorIndex(symptomData)
        }
      }

      return symptomDataToDisplay
    }, data)
  }

  const fhmAndLtl = nfpLines()(
    dateString,
    data.temperature ? data.temperature.value : null,
    columnHeight
  )

  const onDaySelect = (date) => {
    setDate(date)
    navigate('CycleDay')
  }

  // 柱子上只有图标和日期数字，读屏时得说出「几月几日、周期第几天」
  const dayLabel = cycleDayNumber
    ? t('chart.day.accessibility', { date: labelDate, day: cycleDayNumber })
    : t('chart.day.accessibilityNoDay', { date: labelDate })

  return (
    <TouchableOpacity
      accessibilityLabel={dayLabel}
      accessibilityRole="button"
      activeOpacity={1}
      onPress={() => onDaySelect(dateString)}
    >
      {shouldShowTemperatureColumn && (
        <TemperatureColumn
          horizontalLinePosition={fhmAndLtl.drawLtlAt}
          isVerticalLine={fhmAndLtl.drawFhmLine}
          data={data && data.temperature}
          columnHeight={columnHeight}
          isWeekend={isWeekend}
          isFertileWindow={isFertileWindow}
        />
      )}

      <CycleDayLabel
        height={xAxisHeight}
        date={dateString}
        cycleDayNumber={cycleDayNumber}
      />

      {symptomRowSymptoms.map((symptom, i) => {
        const hasSymptomData = Object.prototype.hasOwnProperty.call(
          data,
          symptom
        )
        return (
          <SymptomCell
            index={i}
            key={symptom}
            symptom={symptom}
            symptomValue={hasSymptomData && data[symptom]}
            isSymptomDataComplete={
              hasSymptomData && isSymptomDataComplete(symptom, dateString)
            }
            isWeekend={isWeekend}
            height={symptomHeight}
          />
        )
      })}
    </TouchableOpacity>
  )
}

DayColumn.propTypes = {
  cycleDayNumber: PropTypes.number,
  dateString: PropTypes.string.isRequired,
  chartSymptoms: PropTypes.array,
  columnHeight: PropTypes.number.isRequired,
  navigate: PropTypes.func.isRequired,
  setDate: PropTypes.func.isRequired,
  shouldShowTemperatureColumn: PropTypes.bool,
  symptomHeight: PropTypes.number.isRequired,
  symptomRowSymptoms: PropTypes.array,
  isFertileWindow: PropTypes.bool,
  xAxisHeight: PropTypes.number,
}

// 图表一屏十来列，滚动时如果每列都跟着父组件重渲，
// 每列还要各自查一次库、算一次 NFP 线，低端机会明显掉帧
export default React.memo(DayColumn)
