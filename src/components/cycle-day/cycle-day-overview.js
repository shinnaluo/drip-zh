import React, { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import PropTypes from 'prop-types'
import { LocalDate } from '@js-joda/core'

import AppPage from '../common/app-page'
import SymptomBox from './symptom-box'
import SymptomPageTitle from './symptom-page-title'
import { AppText } from '../common/app-text'

import { getCycleDay } from '../../db'
import { getData, nextDate, prevDate } from '../helpers/cycle-day'
import { useTranslation } from 'react-i18next'

import { isSymptomToggleOn } from '../helpers/symptom-toggles'
import { Colors, Radius, Spacing, Typography } from '../../styles'
import { SYMPTOMS } from '../../config'

const CycleDayOverView = ({ date, setDate, isTemperatureEditView }) => {
  const { t } = useTranslation()
  const cycleDay = getCycleDay(date)
  const today = LocalDate.now().toString()
  const isFuture = date > today

  const [editedSymptom, setEditedSymptom] = useState(
    isTemperatureEditView ? 'temperature' : ''
  )

  const showNextCycleDay = () => {
    setDate(nextDate(date))
  }

  const showPrevCycleDay = () => {
    setDate(prevDate(date))
  }

  const showToday = () => {
    setDate(today)
  }

  const cleanSymptoms = SYMPTOMS.filter(isSymptomToggleOn)
  // 未来日期只留给备注：生理记录写进未来会被当成周期起点，算出负的周期长度；
  // 但「下周三复查」这类提醒本来就该提前写
  const visibleSymptoms = isFuture
    ? cleanSymptoms.filter((symptom) => symptom === 'note')
    : cleanSymptoms

  return (
    <AppPage>
      <SymptomPageTitle
        date={date}
        onNextCycleDay={showNextCycleDay}
        onPrevCycleDay={showPrevCycleDay}
        onToday={showToday}
      />
      {isFuture && (
        <View style={styles.futureNotice}>
          <AppText style={styles.futureTitle}>
            {t('cycleDay.future.title')}
          </AppText>
          <AppText style={styles.futureText}>
            {t('cycleDay.future.text')}
          </AppText>
        </View>
      )}
      <View style={styles.container}>
        {visibleSymptoms.map((symptom) => {
          const symptomData =
            cycleDay && cycleDay[symptom] ? cycleDay[symptom] : null

          return (
            <SymptomBox
              date={date}
              key={symptom}
              symptom={symptom}
              symptomData={symptomData}
              symptomDataToDisplay={getData(symptom, symptomData)}
              editedSymptom={editedSymptom}
              setEditedSymptom={setEditedSymptom}
            />
          )
        })}
      </View>
    </AppPage>
  )
}

CycleDayOverView.propTypes = {
  date: PropTypes.string,
  setDate: PropTypes.func,
  isTemperatureEditView: PropTypes.bool,
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    padding: Spacing.base,
  },
  futureNotice: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginHorizontal: Spacing.base,
    marginTop: Spacing.base,
    padding: Spacing.base,
  },
  futureText: {
    ...Typography.body,
    marginTop: Spacing.small,
  },
  futureTitle: {
    ...Typography.subtitle,
  },
})

export default CycleDayOverView
