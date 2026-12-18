import { Platform } from 'react-native'
import i18n from '../../../i18n/i18n'
import okButton from '../../common/ok-button'
import { showDialog } from '../../common/dialog'

export default function showBackUpReminder(okHandler, cancelHandler) {
  const { t } = i18n
  const translationKey = 'password.backupReminderChangePassword'

  const appendix = t(
    `password.backupReminder.${Platform.OS === 'ios' ? 'ios' : 'android'}`
  )

  showDialog(
    t(`${translationKey}.title`),
    t(`${translationKey}.text`) + ' ' + appendix,
    [
      {
        text: t('shared.cancel'),
        onPress: cancelHandler,
        style: 'cancel',
      },
      {
        ...okButton()[0],
        onPress: okHandler,
      },
    ],
    { onDismiss: cancelHandler }
  )
}
