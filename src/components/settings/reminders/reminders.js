import React from 'react'
import { StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppPage from '../../common/app-page'
import { Segment } from '../../common/segment'
import { AppText } from '../../common/app-text'
import TemperatureReminder from './temperature-reminder'
import PeriodReminder from './period-reminder'

import {
  periodPredictionObservable,
  periodReminderObservable,
  pregnancyObservable,
  tempReminderObservable,
  temperatureTrackingCategoryObservable,
} from '../../../local-storage'

import { Pressable } from 'react-native'
import { useNotificationPermission } from '../../../notifications/use-notification-permission'
import { openNotificationSettings } from '../../../notifications/notifications'
import { usePermissionDialog } from './use-permission-dialog'
import { Colors, Radius, Sizes, Spacing } from '../../../styles'
import okButton from '../../common/ok-button'
import { showDialog } from '../../common/dialog'

const Reminders = () => {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.reminders',
  })
  const requestPermission = usePermissionDialog()
  // 孕期不排经期提醒（period.ts 里同一条件），这里要说清楚为什么收不到
  const isPregnant = !!pregnancyObservable.value?.enabled
  // 体温记录关掉后体温提醒也不排（temperature.ts 里同一条件）
  const isTemperatureTrackingOff = !temperatureTrackingCategoryObservable.value

  // 权限被拒后提示框只会在进这个页面时弹一次，关掉就没了；
  // 之后开关一直是开的、列表里也看不到任何异常，实际一条通知都不会来
  const { isGranted } = useNotificationPermission()
  const isAnyReminderOn = Boolean(
    periodReminderObservable.value?.enabled ||
      tempReminderObservable.value?.enabled
  )
  const isPermissionMissing = isGranted === false && isAnyReminderOn

  const periodReminderDisabledPrompt = () => {
    if (!periodPredictionObservable.value) {
      showDialog(
        t('periodReminder.alert.title'),
        t('periodReminder.alert.text'),
        okButton()
      )
    }
  }

  const tempReminderDisabledPrompt = () => {
    if (!temperatureTrackingCategoryObservable.value) {
      showDialog(
        t('temperatureReminder.alert.title'),
        t('temperatureReminder.alert.text'),
        okButton()
      )
    }
  }

  return (
    <AppPage>
      {isPermissionMissing && (
        <Pressable onPress={openNotificationSettings}>
          <AppText style={styles.permissionHint}>
            {t('permissionMissing')}
          </AppText>
        </Pressable>
      )}
      <Pressable onPress={periodReminderDisabledPrompt}>
        <Segment title={t('periodReminder.title')}>
          {isPregnant && (
            <AppText style={styles.pausedHint}>{t('pregnancyPaused')}</AppText>
          )}
          <PeriodReminder requestPermission={requestPermission} />
        </Segment>
      </Pressable>
      <Pressable onPress={tempReminderDisabledPrompt}>
        <Segment title={t('temperatureReminder.title')} last>
          {isTemperatureTrackingOff && (
            <AppText style={styles.pausedHint}>
              {t('temperaturePaused')}
            </AppText>
          )}
          <TemperatureReminder requestPermission={requestPermission} />
        </Segment>
      </Pressable>
    </AppPage>
  )
}

export default Reminders

const styles = StyleSheet.create({
  permissionHint: {
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.md,
    color: Colors.accentDark,
    fontSize: Sizes.small,
    lineHeight: 20,
    marginBottom: Spacing.base,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.small,
  },
  pausedHint: {
    color: Colors.inkFaint,
    fontSize: Sizes.small,
    lineHeight: 20,
    marginBottom: Spacing.xs,
  },
})
