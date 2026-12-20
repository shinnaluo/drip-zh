import React from 'react'
import * as fs from '@dr.pogodin/react-native-fs'
import PropTypes from 'prop-types'

import Button from '../../common/button'

import ConfirmWithPassword from '../common/confirm-with-password'
import alertError from '../common/alert-error'

import { clearDb, isDbEmpty } from '../../../db'
import { showToast } from '../../helpers/general'
import { hasEncryptionObservable } from '../../../local-storage'
import { EXPORT_FILE_NAME } from './constants'
import { autoBackup, clearBackupsExcept } from './backup'
import { refreshReminders } from '../../../notifications/setup-reminders'
import { Segment } from '../../common/segment'
import { AppText } from '../../common/app-text'
import { useTranslation } from 'react-i18next'
import { showDialog } from '../../common/dialog'
import okButton from '../../common/ok-button'

const exportedFilePath = `${fs.DocumentDirectoryPath}/${EXPORT_FILE_NAME}`

const DeleteData = ({
  closePasswordConfirmation,
  openPasswordConfirmation,
  isPasswordConfirmationOpen,
  setIsLoading,
}) => {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.data.delete',
  })

  const isPasswordSet = hasEncryptionObservable.value

  const onAlertConfirmation = () => {
    isPasswordSet ? openPasswordConfirmation() : deleteAppData()
  }

  const alertBeforeDeletion = async () => {
    const empty = isDbEmpty()
    const hasNoData = empty && !(await fs.exists(exportedFilePath))
    if (hasNoData) {
      return alertError(t('error.noData'))
    }

    // 库里本来就没有记录时，「只保留一份刚自动生成的备份」这句是假的：
    // 没有记录就不会写安全备份，历史备份也不会被删。文案得跟着实际动作走
    showDialog(
      t('dialog.title'),
      empty ? t('dialog.messageNoRecords') : t('dialog.message'),
      [
        {
          // 全 App 最不可逆的一步：跟上轮「删除并导入」一样用 danger 深一档，
          // 以前是普通粉底，和「好的」长得一模一样
          // 空库时这一下只删一个导出文件，按钮不该还写「永久删除应用数据」
          text: empty ? t('dialog.confirmNoRecords') : t('dialog.confirm'),
          style: 'destructive',
          onPress: onAlertConfirmation,
        },
        {
          text: t('dialog.cancel'),
          style: 'cancel',
          onPress: closePasswordConfirmation,
        },
      ]
    )
  }

  const deleteExportedFile = async () => {
    const doesFileExist = await fs.exists(exportedFilePath)
    if (doesFileExist) {
      await fs.unlink(exportedFilePath)
    }
  }

  const deleteAppData = async () => {
    setIsLoading(true)
    try {
      // 清空是不可逆的，先自动留一份，避免误删后无路可退
      let safetyBackup = null
      let backupFailed = false
      // 库里没有记录就什么都没清：这时候连历史备份一起删是纯粹的损失 ——
      // 2.0.18 起「只有设置」的备份是能单独恢复设置的唯一退路，
      // 而这条路径没有安全备份可留（代码里的 autoBackup 压根不会跑），
      // 确认框承诺的「保留一份刚自动生成的」也就不存在
      const cleared = !isDbEmpty()
      if (cleared) {
        try {
          safetyBackup = (await autoBackup()).fileName
        } catch {
          backupFailed = true
        }
        clearDb()
      }
      // 只清数据库是不够的：历史备份里还完整存着记录。
      // 保留刚才那份安全备份，其余一律删掉（含配对的设置快照）。
      //
      // 但安全备份没写成功时一份都不能删：确认框写的是「只保留一份刚自动
      // 生成的、用于反悔的备份」，那一份并不存在，历史备份就是唯一的退路。
      // 以前这里无条件删——磁盘满导致备份失败时，删完就真的什么都不剩了。
      if (cleared && !backupFailed) await clearBackupsExcept(safetyBackup)
      await deleteExportedFile()
      // 提醒是按旧数据排进系统闹钟的：库清空后不做这一下，
      // 第二天早上还会收到「预计 X 月 X 日来月经」，而库里一条记录都没有
      refreshReminders()
      if (!cleared) {
        showToast(t('success.messageOnlyExportedFile'))
      } else if (backupFailed) {
        showDialog(t('title'), t('success.messageWithoutBackup'), okButton())
      } else {
        showToast(t('success.message'))
      }
    } catch {
      alertError(t('error.delete'))
    } finally {
      closePasswordConfirmation()
      setIsLoading(false)
    }
  }

  return (
    <Segment title={t('title')} last>
      <AppText>{t('subTitle')}</AppText>
      {isPasswordConfirmationOpen ? (
        <ConfirmWithPassword
          onSuccess={deleteAppData}
          onCancel={closePasswordConfirmation}
        />
      ) : (
        <Button block onPress={alertBeforeDeletion}>
          {t('title')}
        </Button>
      )}
    </Segment>
  )
}

DeleteData.propTypes = {
  isPasswordConfirmationOpen: PropTypes.bool.isRequired,
  openPasswordConfirmation: PropTypes.func.isRequired,
  closePasswordConfirmation: PropTypes.func.isRequired,
  setIsLoading: PropTypes.func.isRequired,
}

export default DeleteData
