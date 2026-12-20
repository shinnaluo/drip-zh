import AppSwitch from '../../../common/app-switch'
import { Segment } from '../../../common/segment'
import SelectTabGroup from '../../../cycle-day/select-tab-group'
import { AppText } from '../../../common/app-text'
import React, { useState } from 'react'
import { StyleSheet } from 'react-native'
import {
  periodLengthObservable,
  periodPredictionObservable,
  savePeriodLength,
  savePeriodPrediction,
} from '../../../../local-storage'
import {
  PERIOD_LENGTH_OPTIONS,
  toPeriodLength,
} from '../../../../lib/period-fill'
import { Sizes, Spacing, Typography } from '../../../../styles'
import { useTranslation } from 'react-i18next'

export const PeriodPrediction = () => {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.customization.periodPrediction',
  })
  const [isEnabled, setIsEnabled] = useState(periodPredictionObservable.value)
  const [periodLength, setPeriodLength] = useState(
    toPeriodLength(periodLengthObservable.value)
  )

  const periodPredictionText = t(isEnabled ? 'on' : 'off')

  const onToggle = (value) => {
    setIsEnabled(value)
    savePeriodPrediction(value)
  }

  const onSelectPeriodLength = (value) => {
    if (value === periodLength) return
    setPeriodLength(value)
    savePeriodLength(value)
  }

  const periodLengthButtons = PERIOD_LENGTH_OPTIONS.map((days) => ({
    label: t('periodLength.option', { days }),
    value: days,
  }))

  return (
    <Segment title={t('title')}>
      <AppSwitch
        onToggle={onToggle}
        text={periodPredictionText}
        value={isEnabled}
      />
      <AppText style={styles.hint}>{t('periodLength.text')}</AppText>
      {/* 天数以前是死的：标了「开始」只有那一天，后面得自己一天天补 */}
      <SelectTabGroup
        activeButton={periodLength}
        buttons={periodLengthButtons}
        onSelect={onSelectPeriodLength}
        variant="secondary"
      />
      <AppText style={styles.hint}>
        {t('periodLength.current', { days: periodLength })}
      </AppText>
    </Segment>
  )
}

const styles = StyleSheet.create({
  hint: {
    ...Typography.labelLight,
    fontSize: Sizes.small,
    marginTop: Spacing.small,
  },
})
