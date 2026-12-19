import type { TFunction } from 'i18next'

import { useNotificationPermission } from '../../../notifications/use-notification-permission'
import { useTranslation } from 'react-i18next'
import { showDialog } from '../../common/dialog'
import { openNotificationSettings } from '../../../notifications/notifications'

// 进页面不再自动弹框：页面顶部已经有一条常驻提示（permissionMissing），
// 同一件事弹一次框再留一条横幅，等于说了两遍。
// 这里只保留「用户主动打开开关、系统拒绝」那一刻的即时告知。
export const usePermissionDialog = (): (() => Promise<boolean>) => {
  const { request } = useNotificationPermission()
  const { t } = useTranslation()

  const requestPermission = async (): Promise<boolean> => {
    const granted = await request()
    if (!granted) showPermissionDialog(t)
    return granted
  }

  return requestPermission
}

function showPermissionDialog(t: TFunction): void {
  const translationKey = 'sideMenu.settings.reminders.permissionDialog'

  showDialog(t(`${translationKey}.title`), t(`${translationKey}.text`), [
    { text: t('shared.cancel'), style: 'cancel' },
    {
      text: t(`${translationKey}.openSettings`),
      onPress: openNotificationSettings,
    },
  ])
}
