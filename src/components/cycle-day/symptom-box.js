import React from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, View, TouchableOpacity } from 'react-native'

import { AppText } from '../common/app-text'
import DripIcon from '../../assets/icons/drip-icons'
import { getSymptomIcon } from '../helpers/symptom-icon'
import { SymptomEditView } from './symptom-edit-view'

import { isDateInFuture } from '../helpers/cycle-day'

import { Colors, Radius, Sizes, Spacing } from '../../styles'
import { useTranslation } from 'react-i18next'
import { scale } from '../../common/scale-utils'

const SymptomBox = ({
  date,
  symptom,
  symptomData,
  symptomDataToDisplay,
  editedSymptom,
  setEditedSymptom,
}) => {
  const { t } = useTranslation(null, { keyPrefix: 'symptoms' })
  const isSymptomEdited = editedSymptom === symptom
  const isSymptomDisabled = isDateInFuture(date) && symptom !== 'note'
  const isExcluded = symptomData !== null ? symptomData.exclude : false

  const iconColor = isSymptomDisabled ? Colors.inkFaint : Colors.accent
  const iconName = getSymptomIcon(symptom)
  const symptomNameStyle = [
    styles.symptomName,
    isSymptomDisabled && styles.symptomNameDisabled,
    isExcluded && styles.symptomNameExcluded,
  ]
  const textStyle = [
    styles.text,
    isSymptomDisabled && styles.textDisabled,
    isExcluded && styles.textExcluded,
  ]

  return (
    <>
      {isSymptomEdited && (
        <SymptomEditView
          date={date}
          symptom={symptom}
          symptomData={symptomData}
          onClose={() => setEditedSymptom('')}
        />
      )}

      <TouchableOpacity
        accessibilityHint={
          isSymptomDisabled ? t('futureDisabled') : t('tapToEdit')
        }
        accessibilityLabel={t(symptom)}
        accessibilityRole="button"
        accessibilityState={{ disabled: isSymptomDisabled }}
        disabled={isSymptomDisabled}
        onPress={() => setEditedSymptom(symptom)}
        style={styles.container}
        testID={iconName}
      >
        <View
          style={[styles.iconChip, isSymptomDisabled && styles.iconChipMuted]}
        >
          <DripIcon
            color={iconColor}
            isActive={!isSymptomDisabled}
            name={iconName}
            size={Sizes.icon - 8}
          />
        </View>
        <View style={styles.textContainer}>
          <AppText maxFontSizeMultiplier={1.2} style={symptomNameStyle}>
            {t(symptom)}
          </AppText>
          {symptomDataToDisplay ? (
            <AppText
              maxFontSizeMultiplier={1.2}
              numberOfLines={3}
              style={textStyle}
            >
              {symptomDataToDisplay}
            </AppText>
          ) : null}
        </View>
      </TouchableOpacity>
    </>
  )
}

SymptomBox.propTypes = {
  date: PropTypes.string.isRequired,
  symptom: PropTypes.string.isRequired,
  symptomData: PropTypes.object,
  symptomDataToDisplay: PropTypes.string,
  editedSymptom: PropTypes.string.isRequired,
  setEditedSymptom: PropTypes.func.isRequired,
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    elevation: 2,
    flexDirection: 'row',
    height: scale(104),
    marginBottom: Spacing.base,
    paddingHorizontal: Spacing.base - 4,
    paddingVertical: Spacing.base,
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    width: Spacing.symptomTileWidth,
  },
  iconChip: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.accentSoft,
    borderRadius: Radius.lg,
    borderWidth: 1,
    height: scale(48),
    justifyContent: 'center',
    width: scale(48),
  },
  iconChipMuted: {
    borderColor: Colors.border,
  },
  symptomName: {
    color: Colors.ink,
    fontSize: Sizes.base - 1,
    paddingTop: Spacing.xs,
  },
  symptomNameDisabled: {
    color: Colors.grey,
  },
  symptomNameExcluded: {
    color: Colors.greyDark,
  },
  textContainer: {
    flexDirection: 'column',
    justifyContent: 'center',
    marginLeft: Spacing.tiny,
    maxWidth: Spacing.textWidth,
  },
  text: {
    fontSize: Sizes.small,
    fontStyle: 'italic',
  },
  textDisabled: {
    color: Colors.greyLight,
  },
  textExcluded: {
    color: Colors.grey,
  },
})

export default SymptomBox
