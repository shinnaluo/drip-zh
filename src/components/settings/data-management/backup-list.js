import React, { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import * as fs from '@dr.pogodin/react-native-fs'
import { saveDocuments } from '@react-native-documents/picker'
import { useTranslation } from 'react-i18next'

import { Segment } from '../../common/segment'
import { AppText } from '../../common/app-text'
import Button from '../../common/button'
import alertError from '../common/alert-error'
import ConfirmWithPassword from '../common/confirm-with-password'

import importCsv, {
  parseCsvForImportAllowingSettingsOnly,
} from '../../../lib/import-export/import-from-csv'
import { splitSettingsLine } from '../../../lib/import-export/settings-line'
import { withUtf8Bom } from '../../../lib/import-export/csv-bom'
import { withWarnings } from '../../../lib/import-export/backup-warning'
import { buildImportMessage } from '../../../lib/import-export/import-notice'
import { formatStampOf } from '../../../lib/import-export/backup-retention'
import {
  autoBackup,
  backupHasRecords,
  backupHasSettings,
  getBackupSummary,
  listBackups,
  readBackup,
  readBackupSettings,
  applyBackupSettings,
  pruneBackups,
  removeBackup,
} from './backup'
import {
  BACKUP_LIMIT_OPTIONS,
  hasEncryptionObservable,
  reloadSettings,
  saveBackupLimit,
} from '../../../local-storage'
import { applyThemeMode, loadThemeMode } from '../../../theme'
import { refreshReminders } from '../../../notifications/setup-reminders'

import { Colors, Sizes, Spacing } from '../../../styles'
import okButton from '../../common/ok-button'
import { showDialog } from '../../common/dialog'

// 新文件名多两位秒，老文件没有；列表里统一只显示到分钟
const formatStamp = formatStampOf

function formatSize(bytes) {
  if (!bytes) return '0 KB'
  const kb = bytes / 1024
  return kb < 1024 ? `${Math.round(kb)} KB` : `${(kb / 1024).toFixed(1)} MB`
}

const BackupList = ({ setIsLoading }) => {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.data.backup',
  })
  const [backups, setBackups] = useState([])
  const [summary, setSummary] = useState({ count: 0, max: 3, bytes: 0 })
  const [pendingFile, setPendingFile] = useState(null)

  const load = useCallback(async () => {
    try {
      const files = await listBackups()
      // 标出哪份备份自带设置、哪份里只有设置没有记录：
      // 恢复老备份不会回填开关，以前用户看不出区别，会以为恢复失败；
      // 只有设置的备份如果还写「覆盖当前全部数据」，用户会不敢点，
      // 或者以为自己刚记的经期被换成了空的
      const withFlags = await Promise.all(
        files.map(async (file) => ({
          ...file,
          hasSettings: await backupHasSettings(file),
          hasRecords: await backupHasRecords(file),
        }))
      )
      setBackups(withFlags)
      setSummary(await getBackupSummary())
    } catch {
      setBackups([])
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // 备份上限在 3/5/10 份之间循环，改完立刻重算提示里的分母
  const cycleLimit = async () => {
    const index = BACKUP_LIMIT_OPTIONS.indexOf(summary.max)
    const next = BACKUP_LIMIT_OPTIONS[(index + 1) % BACKUP_LIMIT_OPTIONS.length]
    await saveBackupLimit(next)
    // 上限调小立刻按新上限裁剪，并把列表一起刷新：
    // 以前只刷新摘要数字，列表里还挂着 10 份、摘要写「最多 3 份」
    try {
      await pruneBackups()
    } catch {
      // 裁剪失败不阻断，摘要仍按实际份数显示
    }
    await load()
  }

  const restore = async (file) => {
    setIsLoading(true)
    // 安全备份的文件名要留给失败提示：恢复是「清空 + 导入」，
    // 一旦在清空之后出错，这句提示就是用户找回数据唯一的指路牌
    let safetyBackupName = null
    // 真正动过库（走的是「清空 + 导入」而不是只回填设置）才需要这句警告
    let dataReplaced = false
    try {
      // 恢复设置里可能带着另一套外观，先记下当前值，恢复后对比
      const themeBeforeRestore = await loadThemeMode()
      // 恢复是「清空 + 导入」，先把当前数据存一份，
      // 否则点错一份旧备份，现在的数据就再也回不来了
      let backupFailed = false
      try {
        safetyBackupName = (await autoBackup()).fileName
      } catch {
        // 备份失败不阻断恢复，但结果提示里要写清这次没有退路
        backupFailed = true
      }
      const content = await readBackup(file.path)
      // 「只有设置、没有记录」的备份不能走 importCsv：那是「清空 + 导入」，
      // 零条记录也会先把现有数据删光，等于用一份只有设置的文件清库
      const { isEmpty } = await parseCsvForImportAllowingSettingsOnly(content)
      if (!isEmpty) {
        dataReplaced = true
        await importCsv(content, true)
      }
      // 设置（模式/提醒/外观/开关）跟着备份一起回填。
      // 优先用 CSV 里自带的那份：这样「导出到本地」的单文件再拿回来，
      // 走「备份恢复」和走「导入数据」得到的设置是一样的；
      // 没有内嵌行的老备份才回落到配对的 settings-*.json
      let restoredSettings = 0
      // 回填抛错时不能只留个 0：只有设置的那份会报「已回填 0 项设置」，
      // 带记录的那份干脆不提设置，两种都像「这份备份本来就没带设置」
      let settingsFailed = false
      try {
        const inFileSettings = splitSettingsLine(content).settings
        const settings = inFileSettings || (await readBackupSettings(file.name))
        if (settings) {
          restoredSettings = await applyBackupSettings(settings)
          await reloadSettings()
        }
      } catch {
        // 设置回填失败不影响数据恢复，但要在结果里说出来
        settingsFailed = true
      }
      // 备份里可能带着另一个「最多保留 N 份」：回填后立刻按新上限裁剪，
      // 否则把上限从 10 恢复成 3 之后，列表会长期显示「10 份 / 最多 3 份」
      try {
        await pruneBackups()
      } catch {
        // 裁剪失败不影响恢复本身
      }
      // 恢复等于「清空 + 导入」，库里的周期整套换掉了，
      // 已排进系统闹钟的经期提醒还按恢复前的数据算。
      // 「导入数据」和「清空数据」两条路都重排了，恢复这条路漏了
      refreshReminders()
      // 外观走的是 Android 资源重建，JS 里改了设置也不会立刻换肤，
      // 所以这里明确告诉用户「点一下重启生效」，而不是静默不一致
      const themeNeedsRestart =
        restoredSettings > 0 && (await loadThemeMode()) !== themeBeforeRestore

      // 只有设置的那份也会带着另一个外观：这时弹窗上会出现「重启生效」，
      // 正文却不提一句，用户只看到一个来路不明的按钮
      const baseMessage = isEmpty
        ? settingsFailed
          ? t('restoredSettingsFailed', { name: file.name })
          : themeNeedsRestart
          ? t('restoredSettingsOnlyAndTheme', {
              name: file.name,
              count: restoredSettings,
            })
          : t('restoredSettingsOnly', {
              name: file.name,
              count: restoredSettings,
            })
        : restoredSettings
        ? themeNeedsRestart
          ? t('restoredWithSettingsAndTheme')
          : t('restoredWithSettings')
        : t('restored')

      showDialog(
        t('title'),
        withWarnings(baseMessage, [
          // 只有设置的那份已经整句讲清了失败，不再叠一句
          settingsFailed && !isEmpty ? t('settingsApplyFailedWarning') : '',
          backupFailed ? t('backupFailedWarning') : '',
        ]),
        themeNeedsRestart
          ? [
              {
                text: t('restartNow'),
                onPress: async () => applyThemeMode(await loadThemeMode()),
              },
            ]
          : undefined
      )
    } catch (err) {
      // 失败点可能在「清空之后、导入之前/之中」：那时当前数据已经没了，
      // 只说「恢复失败：xxx」等于让用户以为什么都没变。
      // 刚写的安全备份是唯一退路，把它的时间点直接写进提示
      if (dataReplaced && safetyBackupName) {
        alertError(
          t('errorWithBackup', {
            message: err.message,
            name: formatStamp(safetyBackupName),
          })
        )
      } else if (dataReplaced) {
        alertError(t('errorNoBackup', { message: err.message }))
      } else {
        alertError(t('error', { message: err.message }))
      }
    } finally {
      setIsLoading(false)
      setPendingFile(null)
      load()
    }
  }

  const runManualBackup = async () => {
    setIsLoading(true)
    try {
      const { recordCount } = await autoBackup()
      // 没有周期记录时备份里只有设置，不能再说「已备份一份当前数据」
      showDialog(
        t('title'),
        recordCount ? t('manualDone') : t('manualDoneSettingsOnly'),
        okButton()
      )
    } catch (err) {
      alertError(t('error', { message: err.message }))
    } finally {
      setIsLoading(false)
      load()
    }
  }

  // 备份躺在应用私有目录里，换机或存网盘都没有出口；
  // 这里给每份备份一个「导出到本地」，走系统保存面板
  const exportBackup = async (file) => {
    setIsLoading(true)
    try {
      const content = await readBackup(file.path)
      const path = `${fs.TemporaryDirectoryPath}/${file.name}`
      // 和「导出数据」一致带 BOM，否则这份备份拿到 Excel 里看是乱码
      await fs.writeFile(path, withUtf8Bom(content), 'utf8')
      const [saved] = await saveDocuments({
        sourceUris: [`file://${path}`],
        mimeType: 'text/csv',
        fileName: file.name,
      })
      if (saved?.error) throw new Error(saved.error)
      showDialog(t('title'), t('exportDone'), okButton())
    } catch (err) {
      if (err?.code === 'OPERATION_CANCELED') return
      alertError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const confirmDelete = (file) => {
    showDialog(t('deleteTitle'), t('deleteMessage', { name: file.name }), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await removeBackup(file.path)
          } catch (err) {
            alertError(err.message)
          }
          load()
        },
      },
    ])
  }

  // 行末小字要说清这份备份能恢复什么：只有设置的那份不该再写
  // 「覆盖当前数据」，用户会以为点了就丢记录
  const rowHintFor = (file) => {
    if (file.hasRecords === false) return t('rowHintSettingsOnly')
    return file.hasSettings ? t('rowHintWithSettings') : t('rowHint')
  }

  const confirmRestore = (file) => {
    // 恢复是不可撤销的：至少让用户看清是哪一份（时间），
    // 以前只说「会用这份备份覆盖」，列表里有 3 份时无从核对。
    // 恢复还会把设置一起回填（内嵌的 #settings 行或配对的 settings json），
    // 这件事从前只有行末那行小字「含设置」暗示；「导入数据」那条路
    // 已经在用户做选择之前讲清楚，这里用同一套说法补齐
    const settingsOnly = file.hasRecords === false
    const message = buildImportMessage([
      settingsOnly
        ? t('confirmMessageSettingsOnly', { name: formatStamp(file.name) })
        : t('confirmMessage', { name: formatStamp(file.name) }),
      !settingsOnly && file.hasSettings ? t('confirmMessageWithSettings') : '',
    ])
    showDialog(t('confirmTitle'), message, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('confirm'),
        style: 'destructive',
        onPress: () =>
          hasEncryptionObservable.value ? setPendingFile(file) : restore(file),
      },
    ])
  }

  return (
    <Segment title={t('title')}>
      {/* 说明里的份数跟着设置里的上限走：从前固定写「最多保留 3 份」，
          用户把上限调到 10 份后，同一屏上方写着「3 份」、
          右边显示「10 份 ›」，自相矛盾 */}
      <AppText style={styles.explainer}>
        {t('explainer', { max: summary.max })}
      </AppText>
      <AppText style={styles.summary}>{t('plaintextNote')}</AppText>
      <AppText style={styles.summary}>
        {t('summary', {
          count: summary.count,
          max: summary.max,
          size: formatSize(summary.bytes),
        })}
      </AppText>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t('limitAccessibility', { max: summary.max })}
        onPress={cycleLimit}
        style={styles.limitRow}
      >
        <AppText style={styles.rowHint}>{t('limitLabel')}</AppText>
        <AppText style={styles.action}>
          {t('limitValue', { max: summary.max })}
        </AppText>
      </TouchableOpacity>
      <Button block variant="secondary" onPress={runManualBackup}>
        {t('backupNow')}
      </Button>

      {pendingFile && (
        <View style={styles.passwordBlock}>
          <AppText style={styles.explainer}>{t('passwordPrompt')}</AppText>
          <ConfirmWithPassword
            onSuccess={() => restore(pendingFile)}
            onCancel={() => setPendingFile(null)}
          />
        </View>
      )}

      {backups.length === 0 ? (
        <AppText style={styles.empty}>{t('empty')}</AppText>
      ) : (
        backups.map((file) => (
          <View key={file.path} style={styles.row}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t('restoreAccessibility', {
                time: formatStamp(file.name),
              })}
              onPress={() => confirmRestore(file)}
              style={styles.rowMain}
            >
              <View style={styles.rowTextBlock}>
                <AppText style={styles.stamp}>{formatStamp(file.name)}</AppText>
                <AppText style={styles.rowHint}>{rowHintFor(file)}</AppText>
              </View>
            </TouchableOpacity>
            <View style={styles.rowActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t('exportAccessibility', {
                  time: formatStamp(file.name),
                })}
                onPress={() => exportBackup(file)}
                style={styles.textButton}
              >
                <AppText style={styles.action}>{t('export')}</AppText>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t('deleteAccessibility', {
                  time: formatStamp(file.name),
                })}
                onPress={() => confirmDelete(file)}
                style={styles.textButton}
              >
                <AppText style={styles.delete}>{t('delete')}</AppText>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </Segment>
  )
}

BackupList.propTypes = {
  setIsLoading: PropTypes.func.isRequired,
}

export default BackupList

const styles = StyleSheet.create({
  action: {
    color: Colors.accentDark,
    fontSize: Sizes.small,
    marginLeft: Spacing.base,
  },
  delete: {
    color: Colors.orangeText,
    fontSize: Sizes.small,
  },
  textButton: {
    paddingHorizontal: Spacing.small,
    paddingVertical: Spacing.tiny + 2,
  },
  empty: {
    color: Colors.inkSoft,
    fontSize: Sizes.small,
    marginTop: Spacing.small,
  },
  explainer: {
    color: Colors.inkSoft,
    fontSize: Sizes.small,
    marginBottom: Spacing.small,
  },
  passwordBlock: {
    marginTop: Spacing.base,
  },
  limitRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.small,
    paddingVertical: Spacing.tiny,
  },
  row: {
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingBottom: Spacing.tiny,
  },
  rowActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  rowHint: {
    color: Colors.inkSoft,
    fontSize: Sizes.small,
  },
  rowMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: Spacing.small,
  },
  rowTextBlock: {
    flex: 1,
  },
  stamp: {
    color: Colors.ink,
    fontSize: Sizes.small + 1,
  },
  summary: {
    color: Colors.inkSoft,
    fontSize: Sizes.small,
    marginBottom: Spacing.small,
  },
})
