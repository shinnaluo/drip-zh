import React, { useState } from 'react'
import PropTypes from 'prop-types'
import moment from 'moment'
import { getCycleDaysSortedByDate, mapRealmObjToJsObj } from '../../../db'
import getDataAsCsvDataUri from '../../../lib/import-export/export-to-csv'
import alertError from '../common/alert-error'
import { hasRecordedSymptom } from '../../../lib/empty-cycle-day'
import { EXPORT_FILE_NAME } from './constants'
import { collectSettings } from './backup'
import { appendSettingsLine } from '../../../lib/import-export/settings-line'
import { withUtf8Bom } from '../../../lib/import-export/csv-bom'
import { withWarnings } from '../../../lib/import-export/backup-warning'
import * as fs from '@dr.pogodin/react-native-fs'
import { useTranslation } from 'react-i18next'
import { saveDocuments } from '@react-native-documents/picker'

import { AppText } from '../../common/app-text'
import AppSwitch from '../../common/app-switch'
import Button from '../../common/button'
import { Segment } from '../../common/segment'
import Share from 'react-native-share'
import okButton from '../../common/ok-button'
import { showDialog } from '../../common/dialog'

export default function ExportData({
  setIsLoading,
  closePasswordConfirmation,
}) {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.data.export',
  })
  // 默认只导数据：设置那一行 `#settings {...}` 会被 Excel 当成一行脏数据，
  // 而导出的主要用途就是拿去分析。要换机搬设置时再打开这个开关。
  const [withSettings, setWithSettings] = useState(false)

  // 转圈必须包住整个异步过程，之前没 await，加载态刚亮就灭了
  async function startExport() {
    closePasswordConfirmation()
    setIsLoading(true)
    try {
      await exportData()
    } finally {
      setIsLoading(false)
    }
  }

  async function exportData() {
    try {
      const payload = await buildCsvPayload()
      await shareData(payload)
      // 分享面板关掉就什么都不说了，设置没带上这件事必须另说一句
      if (payload.settingsFailed) {
        showDialog(
          t('save.successTitle'),
          t('settingsFailedWarning'),
          okButton()
        )
      }
    } catch (error) {
      alertError(error.message)
    }
  }

  // 直接存成文件：唤起系统「保存到」面板，选目录即写入，不走分享
  async function saveDataToDevice() {
    // 和「导出数据」一样先收起「删除数据」那张卡片里残留的密码输入框：
    // 之前只有分享那条路收，同卡片两枚按钮行为不一致
    closePasswordConfirmation()
    setIsLoading(true)
    let tempPath = null
    try {
      const payload = await buildCsvPayload()
      tempPath = await writeTempCsv(payload)

      const [saved] = await saveDocuments({
        sourceUris: [`file://${tempPath}`],
        mimeType: 'text/csv',
        fileName: payload.fileName,
      })

      if (saved?.error) throw new Error(saved.error)

      // 提示必须跟着开关走：开关默认是关的，文件里只有周期记录。
      // 以前不管开关如何都说「记录与各项设置都在这个文件里」，
      // 存完以为全量备份好了，换机导入才发现提醒、外观、模式全得重设
      showDialog(
        t('save.successTitle'),
        withWarnings(
          withSettings
            ? t('save.successMessage')
            : t('save.successMessageDataOnly'),
          [payload.settingsFailed ? t('settingsFailedWarning') : '']
        ),
        okButton()
      )
    } catch (error) {
      if (error?.code === 'OPERATION_CANCELED') return
      alertError(error.message)
    } finally {
      // 临时目录里的副本用完就删，否则每导出一次就多一份
      if (tempPath) await fs.unlink(tempPath).catch(() => {})
      setIsLoading(false)
    }
  }

  // 文件名、取数、转 CSV 只有这一份实现：
  // 之前「导出到本地」和「分享」各写一遍，改一处漏一处。
  // 含设置时文件名带后缀，避免和分析用的纯净 CSV 混在一起找不着
  async function buildCsvPayload() {
    // 勾了「一并导出设置」时，即使还没有任何周期记录也要能落文件：
    // 换机搬设置不该要求先记一笔经期。此时 CSV 只有表头 + 设置行，
    // 导入端认得这种文件（只回填设置，不动数据）
    const csv = convertDataToCsv(loadDataFromDb({ allowEmpty: withSettings }))
    if (!withSettings) {
      return { fileName: getFileName(false), csv, settingsFailed: false }
    }

    // Android 保存面板一次只能落一个文件，所以设置作为文件末尾一行附上，
    // 单文件自包含才能换机带走模式、提醒、外观。
    // 读设置失败时 appendSettingsLine 会原样返回 csv —— 文件里其实没有设置，
    // 以前文件名照样带「-settings」、还提示「已导出」，换机才发现全要重设。
    // 这里把失败带回调用方，文件名也不再加那个后缀
    const settings = await collectSettings().catch(() => null)
    const settingsFailed = !settings
    return {
      fileName: getFileName(!settingsFailed),
      csv: appendSettingsLine(csv, settings),
      settingsFailed,
    }
  }

  async function writeTempCsv(payload) {
    const path = `${fs.TemporaryDirectoryPath}/${payload.fileName}`
    // 不带 BOM 的 UTF-8 到了 Excel / WPS 里会被按 GBK 解，备注中文全是乱码
    await fs.writeFile(path, withUtf8Bom(payload.csv))
    return path
  }

  function getFileName(includeSettings) {
    const dateString = moment().format('YYYY-MM-DD')
    const suffix = includeSettings ? '-settings' : ''
    return `${EXPORT_FILE_NAME}-${dateString}${suffix}.csv`
  }

  function loadDataFromDb({ allowEmpty = false } = {}) {
    // 空行（记录被删干净、只剩日期）不算数据：否则「一条记录都没有」时
    // 导出不会报「没有数据可以导出」，而是给出一个只有表头的文件
    const cycleDaysByDate = mapRealmObjToJsObj(
      getCycleDaysSortedByDate()
    ).filter(hasRecordedSymptom)
    const hasNoData = cycleDaysByDate.length === 0
    if (hasNoData && !allowEmpty) {
      throw new Error(t('error.noData'))
    }
    return cycleDaysByDate
  }

  function convertDataToCsv(cycleDaysByDate) {
    try {
      return getDataAsCsvDataUri(cycleDaysByDate)
    } catch {
      throw new Error(t('error.conversionFailed'))
    }
  }

  async function shareData(payload) {
    const path = await writeTempCsv(payload)
    try {
      await Share.open({
        title: t('title'),
        url: `file://${path}`,
        subject: t('title'),
        type: 'text/csv',
        showAppsToView: true,
        failOnCancel: false,
      })
    } catch (err) {
      throw new Error(`${t('error.sharingFailed')}: ${err.message}`)
    } finally {
      await fs.unlink(path).catch(() => {})
    }
  }

  return (
    <Segment title={t('button')}>
      <AppText>{t('text')}</AppText>
      <AppSwitch
        onToggle={() => setWithSettings((value) => !value)}
        text={t('withSettings')}
        value={withSettings}
      />
      <Button block onPress={saveDataToDevice}>
        {t('save.button')}
      </Button>
      <Button block variant="secondary" onPress={startExport}>
        {t('button')}
      </Button>
    </Segment>
  )
}

ExportData.propTypes = {
  closePasswordConfirmation: PropTypes.func.isRequired,
  setIsLoading: PropTypes.func.isRequired,
}
