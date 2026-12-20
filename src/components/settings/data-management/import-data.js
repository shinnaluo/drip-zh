import React from 'react'
import PropTypes from 'prop-types'
import { Platform } from 'react-native'
import { pick, types } from '@react-native-documents/picker'
import * as fs from '@dr.pogodin/react-native-fs'
import importCsv, {
  parseCsvForImportAllowingSettingsOnly,
} from '../../../lib/import-export/import-from-csv'
import { buildImportPreview } from '../../../lib/import-export/import-preview'
import {
  buildImportMessage,
  fileCarriesSettings,
} from '../../../lib/import-export/import-notice'
import { withWarnings } from '../../../lib/import-export/backup-warning'
import { splitSettingsLine } from '../../../lib/import-export/settings-line'
import { formatStampOf } from '../../../lib/import-export/backup-retention'
import { getCycleDaysSortedByDate } from '../../../db'
import { applyBackupSettings, autoBackup } from './backup'
import { reloadSettings } from '../../../local-storage'
import { loadThemeMode } from '../../../theme'
import { refreshReminders } from '../../../notifications/setup-reminders'
import alertError from '../common/alert-error'
import { Segment } from '../../common/segment'
import { AppText } from '../../common/app-text'
import Button from '../../common/button'
import { useTranslation } from 'react-i18next'
import okButton from '../../common/ok-button'
import { showDialog } from '../../common/dialog'

export default function ImportData({
  closePasswordConfirmation,
  setIsLoading,
}) {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.data.import',
  })

  async function startImport(shouldDeleteExistingData, fileContent) {
    setIsLoading(true)
    try {
      // 备份失败不阻断导入，但必须把「这次没有备份可退回」带进结果提示
      let backupFailed = false
      // 「删除现有并导入」是先清库再落数据：失败时要把安全备份指给用户，
      // 只说一句「没有导入或更改任何数据」是在骗人
      let safetyBackupName = null
      try {
        safetyBackupName = (await autoBackup()).fileName
      } catch {
        backupFailed = true
      }
      await importData(
        shouldDeleteExistingData,
        fileContent,
        backupFailed,
        safetyBackupName
      )
    } finally {
      // 没有 finally 时，一旦导入抛异常转圈会一直转下去
      setIsLoading(false)
    }
  }

  async function getFileInfo() {
    try {
      const fileInfo = await pick({
        type: [types.csv, 'text/comma-separated-values'],
      })
      return fileInfo[0]
    } catch (error) {
      if (error?.code === 'OPERATION_CANCELED') return // User cancelled the picker, exit any dialogs or menus and move on
      showImportErrorAlert(error)
    }
  }

  async function getFilePath(fileInfo) {
    if (Platform.OS === 'ios') {
      return decodeURI(fileInfo.uri)
    }
    const destPath = `${fs.TemporaryDirectoryPath}/${fileInfo.name}`
    await fs.copyFile(fileInfo.uri, destPath)
    return destPath
  }

  async function getFileContent() {
    const fileInfo = await getFileInfo()
    if (!fileInfo) return null

    try {
      const filePath = await getFilePath(fileInfo)

      return await fs.readFile(filePath, 'utf8')
    } catch {
      showImportErrorAlert(t('error.couldNotOpenFile'))
      return null
    }
  }

  async function importData(
    shouldDeleteExistingData,
    fileContent,
    backupFailed = false,
    safetyBackupName = null
  ) {
    if (!fileContent) return

    try {
      // 带设置的文件里可能是一套不同的外观，先记下当前值再比较：
      // 「从备份恢复」会提示「重启后换肤」，走「导入数据」却不提，
      // 同一个动作两种反馈，用户会以为导入没生效
      const themeBeforeImport = await loadThemeMode()
      await importCsv(fileContent, shouldDeleteExistingData)
      const { count: restoredSettings, failed: settingsFailed } =
        await restoreSettings(fileContent)
      const themeNeedsRestart =
        restoredSettings > 0 && (await loadThemeMode()) !== themeBeforeImport
      // 导入后库里换了一整套数据，旧的经期提醒仍按导入前的周期排着，
      // 不重排就会出现「通知说 12 月 20 日来，首页按新数据说 1 月 3 日」
      refreshReminders()
      const baseMessage =
        restoredSettings > 0
          ? themeNeedsRestart
            ? t('success.messageWithSettingsAndTheme', {
                count: restoredSettings,
              })
            : t('success.messageWithSettings', { count: restoredSettings })
          : t('success.message')
      showDialog(
        t('success.title'),
        withWarnings(baseMessage, [
          settingsFailed ? t('success.settingsApplyFailedWarning') : '',
          backupFailed ? t('success.backupFailedWarning') : '',
        ]),
        okButton()
      )
    } catch (err) {
      // 选的是「删除现有并导入」时，库可能已经清空了，
      // 「没有导入或更改任何数据」这句话就不成立
      if (shouldDeleteExistingData) {
        showImportErrorAlert(
          safetyBackupName
            ? t('error.noDataImportedAfterDelete', {
                message: err.message,
                name: formatStampOf(safetyBackupName),
              })
            : t('error.noDataImportedAfterDeleteNoBackup', {
                message: err.message,
              })
        )
        return
      }
      showImportErrorAlert(err.message)
    }
  }

  // 单文件备份里带着设置快照：导入时顺手回填，换机不用再逐项重设。
  // 返回 { count, failed }：failed 只代表「有设置但回填抛错」，
  // 不能和「文件里根本没有设置」混成一个 0 —— 否则回填失败会静默变成
  // 「这份文件没带设置」，用户以为不需要重设，其实是一半设置没落地
  async function restoreSettings(fileContent) {
    let settings
    try {
      ;({ settings } = splitSettingsLine(fileContent))
    } catch {
      return { count: 0, failed: false }
    }
    if (!settings) return { count: 0, failed: false }
    try {
      const count = await applyBackupSettings(settings)
      if (count > 0) await reloadSettings()
      return { count, failed: false }
    } catch {
      return { count: 0, failed: true }
    }
  }

  // 文件里只有设置快照（没有一条周期记录）：只回填设置，
  // 现有记录一行都不动，也不提供「删除现有」这种会把库清空的选项
  async function applySettingsOnly(fileContent) {
    setIsLoading(true)
    try {
      // 先确认这份文件里确实有设置可回填，再去备份：
      // 否则只差一行 #settings 的文件也会白写一份备份，再报「没有设置」
      let hasSettings = false
      try {
        hasSettings = !!splitSettingsLine(fileContent).settings
      } catch {
        hasSettings = false
      }
      if (!hasSettings) {
        showImportErrorAlert(t('error.settingsMissing'))
        return
      }

      const themeBefore = await loadThemeMode()
      // 覆盖设置同样不可撤销：先按「导入数据」那条路的规矩留一份当前快照，
      // 选错文件时还能从备份里找回原来的开关和外观
      let backupFailed = false
      try {
        await autoBackup()
      } catch {
        backupFailed = true
      }
      const { count, failed } = await restoreSettings(fileContent)
      if (failed) {
        // 逐项写入，抛错时前面的键已经改了，所以只说「可能改了一部分」，
        // 并指向刚留下的那份备份
        showImportErrorAlert(t('error.settingsApplyFailed'))
        return
      }
      if (count === 0) {
        showImportErrorAlert(t('error.settingsMissing'))
        return
      }
      // 提醒开关可能被换掉，系统闹钟要按新设置重排
      refreshReminders()
      const themeNeedsRestart = (await loadThemeMode()) !== themeBefore
      showDialog(
        t('success.title'),
        withWarnings(
          themeNeedsRestart
            ? t('success.settingsOnlyAndTheme', { count })
            : t('success.settingsOnly', { count }),
          [backupFailed ? t('success.backupFailedWarning') : '']
        ),
        okButton()
      )
    } catch (err) {
      showImportErrorAlert(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  // 先选文件、算出影响面，再问「保留还是删除」。
  // 以前是先问再选文件，用户凭记忆决定「替换」还是「清空」，
  // 选错文件的时候只有覆盖完之后才知道。
  async function openImportDialog() {
    closePasswordConfirmation()

    const fileContent = await getFileContent()
    if (!fileContent) return

    let previewLine = ''
    // 这份文件是不是带着设置快照：要连同影响面一起先说清楚，
    // 不能等导入完成再补一句「另外恢复了 N 项设置」
    const carriesSettings = fileCarriesSettings(fileContent)
    let isEmptyFile = false
    try {
      const { cycleDays: incoming, isEmpty } =
        await parseCsvForImportAllowingSettingsOnly(fileContent)
      isEmptyFile = isEmpty
      const preview = buildImportPreview(
        incoming.map((cycleDay) => cycleDay.date),
        getCycleDaysSortedByDate().map((cycleDay) => cycleDay.date)
      )
      if (preview.total > 0) {
        previewLine = t('dialog.preview', preview)
      }
    } catch (err) {
      // 文件本身有问题就当场说清楚，不要让用户点完「替换」再看到报错
      showImportErrorAlert(err.message)
      return
    }

    // 只有表头 + 设置行的文件：没有任何记录可导入，也就不该给
    // 「保留现有 / 删除现有」这两个会动数据的选项 —— 选「删除」等于
    // 用一份只有设置的文件把库清空。直接回填设置就行
    if (isEmptyFile) {
      await applySettingsOnly(fileContent)
      return
    }

    // 顺序由弹窗自己归一化（取消永远排最后），这里只按影响面从小到大排：
    // 合并导入 → 删除并导入（深一档的危险按钮），以前 Android 上还额外把
    // 「删除并导入」挪到第一个，最危险的动作占着最好点的位置
    const buttons = [
      {
        text: t('dialog.replace'),
        onPress: () => startImport(false, fileContent),
      },
      {
        text: t('dialog.delete'),
        style: 'destructive',
        onPress: () => startImport(true, fileContent),
      },
      {
        text: t('dialog.cancel'),
        style: 'cancel',
        onPress: () => {},
      },
    ]

    const message = buildImportMessage([
      t('dialog.message'),
      previewLine,
      carriesSettings ? t('dialog.settingsNotice') : '',
    ])

    showDialog(t('dialog.title'), message, buttons)
  }

  function showImportErrorAlert(message) {
    const errorMessage = t('error.noDataImported', { message })
    alertError(errorMessage)
  }

  return (
    <Segment title={t('button')}>
      <AppText>{t('segmentExplainer')}</AppText>
      <Button block onPress={openImportDialog}>
        {t('button')}
      </Button>
    </Segment>
  )
}

ImportData.propTypes = {
  closePasswordConfirmation: PropTypes.func.isRequired,
  setIsLoading: PropTypes.func.isRequired,
}
