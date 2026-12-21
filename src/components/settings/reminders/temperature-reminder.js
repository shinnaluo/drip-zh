import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { Platform, StyleSheet, TouchableOpacity } from 'react-native'
import DateTimePicker from 'react-native-modal-datetime-picker'

import AppSwitch from '../../common/app-switch'
import { AppText } from '../../common/app-text'

import {
  saveTempReminder,
  tempReminderObservable,
  temperatureTrackingCategoryObservable,
} from '../../../local-storage'
import padWithZeros from '../../helpers/pad-time-with-zeros'
import {
  getNextTemperatureReminder,
  recordedTemperatureToday,
} from '../../../lib/notifications/temperature-reminder-time'
import { getTemperatureDaysSortedByDate } from '../../../db'
import { LocalDate } from '@js-joda/core'
import { pickerDateFromTime } from '../../../lib/picker-date-from-time'

import { useTranslation } from 'react-i18next'
import { Colors, Sizes, Spacing, Typography } from '../../../styles'
import i18n from '../../../i18n/i18n'

const TemperatureReminder = ({ requestPermission }) => {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.reminders.temperatureReminder',
  })
  const [isEnabled, setIsEnabled] = useState(
    tempReminderObservable.value.enabled
  )
  const [isTimePickerVisible, setIsTimePickerVisible] = useState(false)
  const [time, setTime] = useState(tempReminderObservable.value.time)

  const temperatureReminderToggle = async (value) => {
    if (value) {
      if (!(await requestPermission())) return
      setIsTimePickerVisible(true)
    } else {
      saveTempReminder({ enabled: false })
      setIsEnabled(false)
    }
  }

  const onPickDate = (date) => {
    const pickedTime = padWithZeros(date)
    setIsEnabled(true)
    setIsTimePickerVisible(false)
    setTime(pickedTime)
    saveTempReminder({ time: pickedTime, enabled: true })
  }

  const onPickDateCancel = () => {
    setIsTimePickerVisible(false)
  }

  // 打开时的时间选择框用「已存的提醒时间」预填：
  // 以前总是拿当前时刻，想从 06:30 改成 06:00 得自己先拨回去
  const pickerDate = pickerDateFromTime(time)

  const tempReminderText =
    time && isEnabled ? t('timeSet', { time }) : t('noTimeSet')

  // 经期提醒那块会印「下次提醒：X 月 X 日 06:00」，体温这块只说「每天 06:30」，
  // 过了这个点其实是明天才会响，用户以为今天马上要来一下。
  // 用和排程同一个纯函数算，落到今天还是明天说得准。
  const showReminderHint = (() => {
    if (!isEnabled || !time) return ''
    if (!temperatureTrackingCategoryObservable.value) return ''

    // 今天已经记过体温就不再今天催，和排程一样按「明天」说
    let recordedToday = false
    try {
      recordedToday = recordedTemperatureToday(
        getTemperatureDaysSortedByDate(),
        LocalDate.now().toString()
      )
    } catch {
      recordedToday = false
    }

    const next = getNextTemperatureReminder(time, Date.now(), { recordedToday })
    if (!next) return ''

    return next.isTomorrow
      ? t('nextReminderTomorrow', { time })
      : t('nextReminderToday', { time })
  })()

  return (
    <>
      <AppSwitch
        onToggle={temperatureReminderToggle}
        text={tempReminderText}
        value={isEnabled}
        disabled={!temperatureTrackingCategoryObservable.value}
      />
      {isEnabled && time && (
        // 和经期提醒一样给一行可点的提醒时间：
        // 以前只能「关掉再打开」才能改时间，还要重新过一遍通知权限
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t('timeAccessibility', { time })}
          onPress={() => setIsTimePickerVisible(true)}
          style={styles.timeRow}
        >
          <AppText style={styles.timeLabel}>{t('timeLabel')}</AppText>
          <AppText style={styles.timeValue}>{time}</AppText>
        </TouchableOpacity>
      )}
      {isEnabled && showReminderHint && (
        <AppText style={styles.planHint}>{showReminderHint}</AppText>
      )}
      <DateTimePicker
        isVisible={isTimePickerVisible}
        date={pickerDate}
        mode="time"
        onConfirm={onPickDate}
        onCancel={onPickDateCancel}
        confirmText={i18n.t('shared.ok')}
        cancelText={i18n.t('shared.cancel')}
        is24Hour
        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
      />
    </>
  )
}

TemperatureReminder.propTypes = {
  requestPermission: PropTypes.func.isRequired,
}

export default TemperatureReminder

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
