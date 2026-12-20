import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { Platform, StyleSheet, TouchableOpacity } from 'react-native'
import DateTimePicker from 'react-native-modal-datetime-picker'
import { useTranslation } from 'react-i18next'

import AppSwitch from '../../common/app-switch'
import { AppText } from '../../common/app-text'
import AdvanceNoticeDaysSlider from '../customization/advance-notice-days-slider'

import {
  periodReminderObservable,
  savePeriodReminder,
  periodPredictionObservable,
  saveAdvanceNoticeDays,
  advanceNoticeDaysObservable,
  periodReminderTimeObservable,
  pregnancyObservable,
  savePeriodReminderTime,
  toReminderTime,
} from '../../../local-storage'
import cycleModule from '../../../lib/cycle'
import { buildPeriodReminderPlan } from '../../../lib/notifications/period-reminder-plan'
import { pickerDateFromTime } from '../../../lib/picker-date-from-time'
import { PERIOD_REMINDER_IDS } from '../../../lib/notifications/period-reminder-ids'
import { dateToFullDate } from '../../helpers/format-date'
import padWithZeros from '../../helpers/pad-time-with-zeros'
import { Colors, Sizes, Spacing, Typography } from '../../../styles'
import i18n from '../../../i18n/i18n'

const PeriodReminder = ({ requestPermission }) => {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.reminders.periodReminder',
  })

  const isPeriodPredictionEnabled = periodPredictionObservable.value

  const [isPeriodReminderEnabled, setIsPeriodReminderEnabled] = useState(
    periodReminderObservable.value.enabled
  )

  const [advanceNoticeDays, setAdvanceNoticeDays] = useState(
    advanceNoticeDaysObservable.value
  )

  const [reminderTime, setReminderTime] = useState(
    toReminderTime(periodReminderTimeObservable.value)
  )

  const [isTimePickerVisible, setIsTimePickerVisible] = useState(false)

  const periodReminderToggle = async (isEnabled) => {
    if (isEnabled && !(await requestPermission())) return

    setIsPeriodReminderEnabled(isEnabled)
    savePeriodReminder({ enabled: isEnabled })
  }

  const handleAdvanceNoticeDaysChange = ([days]) => {
    setAdvanceNoticeDays(days)
    saveAdvanceNoticeDays(days)
  }

  const onPickTime = (date) => {
    setIsTimePickerVisible(false)
    // 和体温提醒一样存 HH:MM，整点只是其中一种
    const time = padWithZeros(date)
    setReminderTime(time)
    savePeriodReminderTime(time)
  }

  // 「HH:mm → 选择器 Date」只该有一个实现：体温提醒和体温记录都走
  // lib/picker-date-from-time，只有这里自己 split 拼 Date，
  // 存着的值一旦是坏的就会把 Invalid Date 交给原生选择器
  const pickerDate = pickerDateFromTime(reminderTime)

  const isReminderEnabled = isPeriodPredictionEnabled && isPeriodReminderEnabled

  // 关掉周期预测后这个开关会变灰，但文案还在说「设置一个提醒」，
  // 点了没反应也没有原因，用户会以为是开关坏了
  const reminderText = !isPeriodPredictionEnabled
    ? t('reminderNeedsPrediction')
    : isReminderEnabled
    ? t('reminderText', { count: advanceNoticeDays })
    : t('reminderTextDisabled')

  // 开关开着不等于真有提醒：排程会跳过时间已经过去的窗口，
  // 孕期则一条都不排。把「实际排到哪天」或「为什么没排上」直接印在下面，
  // 用户不用等到某个早上什么都没发生才发现。
  const reminderPlan = (() => {
    if (!isReminderEnabled) return null
    if (pregnancyObservable.value?.enabled) return null

    const predictions = cycleModule().getPredictedMenses()
    return {
      hasPrediction: predictions.length > 0,
      plan: buildPeriodReminderPlan({
        predictions,
        advanceNoticeDays,
        reminderTime,
        maxReminders: PERIOD_REMINDER_IDS.length,
      }),
    }
  })()

  return (
    <>
      <AppSwitch
        onToggle={periodReminderToggle}
        text={reminderText}
        value={isReminderEnabled}
        disabled={!isPeriodPredictionEnabled}
      />
      {isReminderEnabled && (
        <>
          <AdvanceNoticeDaysSlider
            advanceNoticeDays={advanceNoticeDays}
            onAdvanceNoticeDaysChange={handleAdvanceNoticeDaysChange}
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t('timeAccessibility', {
              time: reminderTime,
            })}
            onPress={() => setIsTimePickerVisible(true)}
            style={styles.timeRow}
          >
            <AppText style={styles.timeLabel}>{t('timeLabel')}</AppText>
            <AppText style={styles.timeValue}>{reminderTime}</AppText>
          </TouchableOpacity>
          {reminderPlan && (
            <AppText style={styles.planHint}>
              {reminderPlan.plan.length
                ? t('nextReminder', {
                    date: dateToFullDate(reminderPlan.plan[0].dateString),
                    time: reminderTime,
                  })
                : reminderPlan.hasPrediction
                ? t('reminderPassed')
                : t('reminderNoPrediction')}
            </AppText>
          )}
          <DateTimePicker
            isVisible={isTimePickerVisible}
            mode="time"
            date={pickerDate}
            onConfirm={onPickTime}
            onCancel={() => setIsTimePickerVisible(false)}
            confirmText={i18n.t('shared.ok')}
            cancelText={i18n.t('shared.cancel')}
            is24Hour
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          />
        </>
      )}
    </>
  )
}

PeriodReminder.propTypes = {
  requestPermission: PropTypes.func.isRequired,
}

const styles = StyleSheet.create({
  timeLabel: {
    color: Colors.inkSoft,
    fontSize: Sizes.small + 1,
  },
  timeRow: {
    alignItems: 'center',
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.small,
    paddingVertical: Spacing.small,
  },
  timeValue: {
    color: Colors.accentDark,
    fontSize: Sizes.small + 1,
  },
  planHint: {
    ...Typography.hint,
    marginBottom: Spacing.small,
  },
})

export default PeriodReminder
