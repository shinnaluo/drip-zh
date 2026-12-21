import React, { useState } from 'react'

import { StyleSheet } from 'react-native'

import { LearnMore } from './learn-more'
import { ModalWithInfo } from '../modal/modal-with-info'
import { SymptomEditForm } from './symptom-edit-form'

import { blank, save, SymptomData } from '../helpers/cycle-day'
import { dateToTitle } from '../helpers/format-date'
import Button from '../common/button'
import { useToday } from '../../common/use-today'
import {
  endPeriodOn,
  getBleedingDaysSortedByDate,
  getCycleStartsSortedByDate,
} from '../../db'
import { periodLengthObservable } from '../../local-storage'
import { canEndPeriodOn } from '../../lib/period-fill'
import { noteWithoutValue } from '../../lib/symptom-note-guard'
import { Spacing } from '../../styles'
import { showToast } from '../helpers/general'
import { showDialog } from '../common/dialog'

import { capitalizeFirstLetter } from '../../common/string'
import { Symptom } from '../../config'
import { useTranslation } from 'react-i18next'

interface SymptomEditViewProps {
  date: string
  onClose: () => void
  symptom: Symptom
  symptomData?: SymptomData | null
}

export const SymptomEditView = ({
  date,
  onClose,
  symptom,
  symptomData,
}: SymptomEditViewProps) => {
  const { t } = useTranslation()
  const symptomLabel = t(`symptoms.${symptom}`)
  const symptomTitle = capitalizeFirstLetter(symptomLabel)
  const initialData = symptomData ?? blank[symptom]
  const [data, setData] = useState(initialData)

  // 经期是一段连续的日子：默认经期天数一铺，用户要能说「到这天就结束了」。
  // 以前只能一天天去删，删漏一天，日历上就多一天经期
  const today = useToday()
  const latestStart =
    symptom === 'bleeding'
      ? (getCycleStartsSortedByDate() || [])[0]?.date
      : null
  // 手记的经期可能比默认天数长：结束日要能看到「实际记到的最后一天」
  const lastBleedingDate =
    symptom === 'bleeding'
      ? (getBleedingDaysSortedByDate() || [])[0]?.date
      : null
  const canEndPeriod =
    symptom === 'bleeding' &&
    canEndPeriodOn({
      date,
      start: latestStart,
      length: periodLengthObservable.value,
      lastBleedingDate,
      today,
    })

  const onEndPeriod = () => {
    showDialog(
      t('cycleDay.periodEnd.title'),
      t('cycleDay.periodEnd.message', { date: dateToTitle(date) }),
      [
        { text: t('shared.cancel'), style: 'cancel' },
        {
          text: t('cycleDay.periodEnd.confirm'),
          style: 'destructive',
          onPress: () => {
            endPeriodOn(date)
            showToast(t('cycleDay.periodEnd.done'))
            onClose()
          },
        },
      ]
    )
  }

  // 删除一条已记的症状是不可撤销的（连备注一起没），先问一句；
  // 以前点一下就删，删完只弹个转瞬即逝的提示
  const onRemove = () => {
    showDialog(
      t('cycleDay.symptomEditModal.removeTitle'),
      t('cycleDay.symptomEditModal.removeMessage', { symptom: symptomLabel }),
      [
        { text: t('shared.cancel'), style: 'cancel' },
        {
          text: t('cycleDay.symptomEditModal.remove'),
          style: 'destructive',
          onPress: () => {
            save[symptom](data, date, true)
            showToast(t('cycleDay.symptomEditModal.dataDeleted'))
            onClose()
          },
        },
      ]
    )
  }

  const onSave = () => {
    const hasDataChanged = JSON.stringify(data) !== JSON.stringify(initialData)

    // 体温、排卵试纸没有数值时，备注没有地方存：以前照常关窗还提示「已保存」，
    // 用户写的备注就静默没了。这里先问一句，别默默丢数据
    if (hasDataChanged && noteWithoutValue({ symptom, data })) {
      showDialog(
        t('cycleDay.symptomEditModal.noteNeedsValue.title'),
        t('cycleDay.symptomEditModal.noteNeedsValue.message', {
          symptom: symptomLabel,
        }),
        [
          {
            text: t('cycleDay.symptomEditModal.noteNeedsValue.enterValue'),
            // 「回去填数值」只是把弹窗关掉，窗口本身不关，按取消的样式排
            style: 'cancel',
          },
          {
            text: t('cycleDay.symptomEditModal.noteNeedsValue.discard'),
            style: 'destructive',
            onPress: () => {
              // 明确选择「丢掉这条备注」：数值本来就是空的，这一格按删除处理
              save[symptom](data, date, true)
              onClose()
            },
          },
        ]
      )
      return
    }

    if (hasDataChanged) {
      save[symptom](data, date, false)
      showToast(t('cycleDay.symptomEditModal.dataSaved'))
    }

    onClose()
  }

  return (
    <ModalWithInfo
      infoContent={<LearnMore symptom={symptom} />}
      infoTitle={t('cycleDay.symptomEditModal.learnMore.symptomTitle', {
        symptom: symptomLabel,
      })}
      onClose={onSave}
      title={symptomTitle}
    >
      <SymptomEditForm
        data={data}
        date={date}
        onChange={setData}
        onRemove={onRemove}
        onSave={onSave}
        canRemove={symptomData != null}
        symptom={symptom}
      />
      {canEndPeriod && (
        <Button
          block
          onPress={onEndPeriod}
          style={styles.endPeriodButton}
          variant="secondary"
        >
          {t('cycleDay.periodEnd.action')}
        </Button>
      )}
    </ModalWithInfo>
  )
}

// 和表单里的按钮同一套间距：以前弹窗底部只留一枚按钮，多出来的这枚要自己收边
const styles = StyleSheet.create({
  endPeriodButton: {
    marginTop: Spacing.small,
  },
})
