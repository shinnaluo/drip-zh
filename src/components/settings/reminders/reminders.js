import React, { useEffect, useState } from 'react'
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

  // 权限被拒时，开关看着是开的、列表里也看不出任何异常，实际一条通知都不会来。
  // 提示条常驻在页面顶部，点了直接去系统设置
  const { isGranted } = useNotificationPermission()
  // 开关是在子组件里改的，父组件不会因此重渲染；直接读 .value 的话，
  // 用户在本页把开关打开、权限又被拒时，这条提示要退出重进才出现
  const [isAnyReminderOn, setIsAnyReminderOn] = useState(readAnyReminderOn)
  useEffect(() => {
    const sync = () => setIsAnyReminderOn(readAnyReminderOn())
    const unsubscribers = [
      periodReminderObservable(sync, false),
      tempReminderObservable(sync, false),
    ]
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
  }, [])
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
    <AppPage title={t('title')}>
      {isPermissionMissing && (
        <Pressable
          accessibilityRole="button"
          onPress={openNotificationSettings}
        >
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

const readAnyReminderOn = () =>
  Boolean(
    periodReminderObservable.value?.enabled ||
      tempReminderObservable.value?.enabled
  )

const styles = StyleSheet.create({
  permissionHint: {
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.md,
    color: Colors.accentDark,
    fontSize: Sizes.small,
    lineHeight: 20,
    marginBottom: Spacing.base,
    // 下面两张卡都是左右内缩 16，这条提示条却顶到屏幕两边，
    // 圆角在屏幕边缘被切掉，看着像另一套版式
    marginHorizontal: Spacing.base,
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
