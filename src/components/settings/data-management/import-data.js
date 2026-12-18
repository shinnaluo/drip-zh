import React from 'react'
import PropTypes from 'prop-types'
import { Alert, Platform } from 'react-native'
import { pick, types } from '@react-native-documents/picker'
import * as fs from '@dr.pogodin/react-native-fs'
import importCsv from '../../../lib/import-export/import-from-csv'
import { splitSettingsLine } from '../../../lib/import-export/settings-line'
import { applyBackupSettings, autoBackup } from './backup'
import { reloadSettings } from '../../../local-storage'
import { loadThemeMode } from '../../../theme'
import { refreshReminders } from '../../../notifications/setup-reminders'
import alertError from '../common/alert-error'
import { Segment } from '../../common/segment'
import { AppText } from '../../common/app-text'
import Button from '../../common/button'
import { useTranslation } from 'react-i18next'

export default function ImportData({
  closePasswordConfirmation,
  setIsLoading,
}) {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.data.import',
  })

  async function startImport(shouldDeleteExistingData) {
    setIsLoading(true)
    try {
      await autoBackup().catch(() => {
        // 备份失败不阻断导入
      })
      await importData(shouldDeleteExistingData)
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

  async function importData(shouldDeleteExistingData) {
    const fileContent = await getFileContent()
    if (!fileContent) return

    try {
      // 带设置的文件里可能是一套不同的外观，先记下当前值再比较：
      // 「从备份恢复」会提示「重启后换肤」，走「导入数据」却不提，
      // 同一个动作两种反馈，用户会以为导入没生效
      const themeBeforeImport = await loadThemeMode()
      await importCsv(fileContent, shouldDeleteExistingData)
      const restoredSettings = await restoreSettings(fileContent)
      const themeNeedsRestart =
        restoredSettings > 0 && (await loadThemeMode()) !== themeBeforeImport
      // 导入后库里换了一整套数据，旧的经期提醒仍按导入前的周期排着，
      // 不重排就会出现「通知说 12 月 20 日来，首页按新数据说 1 月 3 日」
      refreshReminders()
      Alert.alert(
        t('success.title'),
        restoredSettings > 0
          ? themeNeedsRestart
            ? t('success.messageWithSettingsAndTheme', {
                count: restoredSettings,
              })
            : t('success.messageWithSettings', { count: restoredSettings })
          : t('success.message')
      )
    } catch (err) {
      showImportErrorAlert(err.message)
    }
  }

  // 单文件备份里带着设置快照：导入时顺手回填，换机不用再逐项重设
  async function restoreSettings(fileContent) {
    try {
      const { settings } = splitSettingsLine(fileContent)
      if (!settings) return 0
      const count = await applyBackupSettings(settings)
      if (count > 0) await reloadSettings()
      return count
    } catch {
      // 设置回填失败不影响数据导入
      return 0
    }
  }

  function openImportDialog() {
    closePasswordConfirmation()

    let buttons = [
      {
        text: t('dialog.cancel'),
        style: 'cancel',
        onPress: () => {},
      },
      {
        text: t('dialog.replace'),
        onPress: () => startImport(false),
      },
      {
        text: t('dialog.delete'),
        onPress: () => startImport(true),
      },
    ]

    if (Platform.OS === 'android') {
      buttons = [buttons[0], buttons[2], buttons[1]]
    }

    Alert.alert(t('dialog.title'), t('dialog.message'), buttons)
  }

  function showImportErrorAlert(message) {
    const errorMessage = t('error.noDataImported', { message })
    alertError(errorMessage)
  }

  return (
    <Segment title={t('button')}>
      <AppText>{t('segmentExplainer')}</AppText>
      <Button onPress={openImportDialog}>{t('button')}</Button>
    </Segment>
  )
}

ImportData.propTypes = {
  closePasswordConfirmation: PropTypes.func.isRequired,
  setIsLoading: PropTypes.func.isRequired,
}
