import React from 'react'
import PropTypes from 'prop-types'

import Button from '../../common/button'

import ConfirmWithPassword from '../common/confirm-with-password'
import alertError from '../common/alert-error'

import { clearDb, isDbEmpty } from '../../../db'
import { showToast } from '../../helpers/general'
import { hasEncryptionObservable } from '../../../local-storage'
import { autoBackup, clearBackupsExcept, listBackups } from './backup'
import { refreshReminders } from '../../../notifications/setup-reminders'
import { Segment } from '../../common/segment'
import { AppText } from '../../common/app-text'
import { useTranslation } from 'react-i18next'
import { showDialog } from '../../common/dialog'
import okButton from '../../common/ok-button'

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
    // 空库时这条路上还剩什么可删？只有历史备份。
    // 从前这里判断的是 `${DocumentDirectoryPath}/drip-data` 这个文件，
    // 而全仓没有任何一行代码写它（导出走系统「保存到」面板，落在用户自己
    // 选的目录），于是空库用户永远只看到「没有可删除的数据」，
    // 想彻底清掉旧备份只能回备份列表一份份点删
    let backupCount = 0
    if (empty) {
      try {
        backupCount = (await listBackups()).length
      } catch {
        // 列不出来就当没有：宁可少提供一个危险操作
        backupCount = 0
      }
      if (!backupCount) return alertError(t('error.noData'))
    }

    // 空库时没有安全备份可留，历史备份会全部删掉：文案得跟着实际动作走
    showDialog(
      t('dialog.title'),
      empty
        ? t('dialog.messageNoRecords', { count: backupCount })
        : t('dialog.message'),
      [
        {
          // 全 App 最不可逆的一步：跟上轮「删除并导入」一样用 danger 深一档，
          // 以前是普通粉底，和「好的」长得一模一样
          // 空库时删的是备份而不是记录，按钮不能还写「永久删除应用数据」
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

  const deleteAppData = async () => {
    setIsLoading(true)
    try {
      // 清空是不可逆的，先自动留一份，避免误删后无路可退
      let safetyBackup = null
      let backupFailed = false
      // 库里没有记录就没有「清空」可言：这条路径不写安全备份
      //（写了也只是一份空库快照），删掉的只有历史备份本身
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
      if (cleared) {
        if (!backupFailed) await clearBackupsExcept(safetyBackup)
        // 提醒是按旧数据排进系统闹钟的：库清空后不做这一下，
        // 第二天早上还会收到「预计 X 月 X 日来月经」，而库里一条记录都没有
        refreshReminders()
      } else {
        // 空库：没有记录可清，也没有安全备份的意义，删的就是备份本身
        await clearBackupsExcept(null)
      }
      if (!cleared) {
        showToast(t('success.messageBackupsOnly'))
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
