import i18n from '../../../i18n/i18n'
import { showDialog } from '../../common/dialog'

export default function alertError(msg) {
  showDialog(i18n.t('shared.error'), msg)
}
