import React, { useState } from 'react'

import { LearnMore } from './learn-more'
import { ModalWithInfo } from '../modal/modal-with-info'
import { SymptomEditForm } from './symptom-edit-form'

import { blank, save, SymptomData } from '../helpers/cycle-day'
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
    </ModalWithInfo>
  )
}
