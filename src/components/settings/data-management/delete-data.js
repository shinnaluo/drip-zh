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
    const hasNoData = isDbEmpty() && !(await fs.exists(exportedFilePath))
    if (hasNoData) {
      return alertError(t('error.noData'))
    }

    showDialog(t('dialog.title'), t('dialog.message'), [
      {
        // 全 App 最不可逆的一步：跟上轮「删除并导入」一样用 danger 深一档，
        // 以前是普通粉底，和「好的」长得一模一样
        text: t('dialog.confirm'),
        style: 'destructive',
        onPress: onAlertConfirmation,
      },
      {
        text: t('dialog.cancel'),
        style: 'cancel',
        onPress: closePasswordConfirmation,
      },
    ])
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
      if (!isDbEmpty()) {
        try {
          safetyBackup = await autoBackup()
        } catch {
          // 备份失败不阻断删除
        }
        clearDb()
      }
      // 只清数据库是不够的：历史备份里还完整存着记录。
      // 保留刚才那份安全备份，其余一律删掉（含配对的设置快照）。
      await clearBackupsExcept(safetyBackup)
      await deleteExportedFile()
      // 提醒是按旧数据排进系统闹钟的：库清空后不做这一下，
      // 第二天早上还会收到「预计 X 月 X 日来月经」，而库里一条记录都没有
      refreshReminders()
      showToast(t('success.message'))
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
