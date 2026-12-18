import notifee, {
  AndroidImportance,
  AuthorizationStatus,
  RepeatFrequency,
  TriggerType,
} from 'react-native-notify-kit'
import { Linking, Platform } from 'react-native'
import { NOTIFICATION_LIGHT_COLOR, ReminderId } from './types'

export interface ReminderContent {
  title: string
  body: string
  channelName: string
  importance: AndroidImportance
}

export const isAuthorized = async (): Promise<boolean> => {
  const { authorizationStatus } = await notifee.getNotificationSettings()
  return authorizationStatus >= AuthorizationStatus.AUTHORIZED
}

export const requestPermission = async (): Promise<boolean> => {
  if (await isAuthorized()) return true

  const { authorizationStatus } = await notifee.requestPermission()
  return authorizationStatus >= AuthorizationStatus.AUTHORIZED
}

export const scheduleReminder = async (
  id: ReminderId,
  { title, body, channelName, importance }: ReminderContent,
  timestamp: number,
  repeatFrequency?: RepeatFrequency
): Promise<void> => {
  if (!(await isAuthorized())) return

  // period2 / period3 只是「备用实例」，通知渠道统一落到 period 上，
  // 否则系统通知设置里会出现三个同名渠道
  const channelId = id.replace(/\d+$/, '')
  await notifee.createChannel({
    id: channelId,
    name: channelName,
    importance,
  })

  await notifee.createTriggerNotification(
    {
      id,
      title,
      body,
      android: {
        channelId,
        pressAction: { id: 'default', launchActivity: 'default' },
        smallIcon: 'ic_notification',
        color: NOTIFICATION_LIGHT_COLOR,
        lightUpScreen: true,
      },
    },
    {
      type: TriggerType.TIMESTAMP,
      timestamp,
      ...(repeatFrequency && { repeatFrequency }),
    }
  )
}

// 提醒是用 createTriggerNotification 排进系统闹钟的：
// 只调 cancelNotification 仅仅把「已经弹出来」的那条从通知栏抹掉，
// 排在 AlarmManager 里的下一次仍会照常弹。之前孕期、关预测、关记录项
// 这几处「立刻撤掉提醒」在真机上因此等于没撤，必须用触发器接口取消
export const cancelReminder = async (id: ReminderId): Promise<void> => {
  await Promise.all([
    notifee.cancelTriggerNotification(id).catch(() => {}),
    notifee.cancelNotification(id),
  ])
}

export const openNotificationSettings = (): Promise<void> =>
  Platform.OS === 'android'
    ? notifee.openNotificationSettings()
    : Linking.openSettings()
