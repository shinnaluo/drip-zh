import React from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, TouchableOpacity, View } from 'react-native'

import { AppText } from '../common/app-text'

import { Colors, Containers } from '../../styles'
import { useTranslation } from 'react-i18next'
import { showDialog } from '../common/dialog'

export default function SelectTabGroup({
  activeButton,
  buttons,
  onSelect,
  disabled = false,
  variant = 'primary',
}) {
  const { t } = useTranslation()
  const isSecondary = variant === 'secondary'
  // TODO https://gitlab.com/bloodyhealth/drip/-/issues/707
  const oneTimeTransformIntoNumber =
    typeof activeButton === 'boolean' && Number(activeButton)

  // Disable is only used for secondarySymptom in customization, if more come up maybe consider more tidy solution
  const showDisabledAlert = (label) => {
    if (label === t('symptoms.cervix') || label === t('symptoms.mucus')) {
      showDialog(
        t('sideMenu.settings.customization.secondarySymptom.alert.title'),
        t(
          'sideMenu.settings.customization.secondarySymptom.alert.textFertilityTrackingDisabled'
        ),
        [{ text: t('shared.ok') }]
      )
    }
  }

  return (
    <View style={styles.container}>
      {buttons.map(({ label, value }, i) => {
        const isActive =
          value === activeButton || value === oneTimeTransformIntoNumber
        const boxStyle = [
          styles.box,
          isActive && styles.boxActive,
          isSecondary && styles.purpleBox,
          isSecondary && isActive && styles.activePurpleBox,
          disabled && styles.disabledBox,
        ]
        const textStyle = [
          styles.text,
          isSecondary && styles.purpleText,
          isActive && styles.textActive,
          isSecondary && isActive && styles.activePurpleText,
          disabled && styles.greyText,
        ]

        return (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ disabled: !!disabled, selected: isActive }}
            onPress={() =>
              !disabled ? onSelect(value) : showDisabledAlert(label)
            }
            key={i}
            style={boxStyle}
          >
            <AppText style={textStyle}>{label}</AppText>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

SelectTabGroup.propTypes = {
  // 值是数字（症状等级）、字符串（外观主题）或布尔（症状有无）都可能
  activeButton: PropTypes.oneOfType([
    PropTypes.number,
    PropTypes.string,
    PropTypes.bool,
  ]),
  buttons: PropTypes.array.isRequired,
  onSelect: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  variant: PropTypes.oneOf(['primary', 'secondary']),
}

const styles = StyleSheet.create({
  box: {
    ...Containers.box,
    // 深色主题的 border 和 surface 几乎同色，未选中的按钮会像漂浮的文字
    borderColor: Colors.inkFaint,
  },
  boxActive: {
    ...Containers.boxActive,
  },
  container: {
    ...Containers.selectGroupContainer,
  },
  text: {
    color: Colors.inkSoft,
  },
  textActive: {
    color: Colors.accentDark,
    fontWeight: '700',
  },
  purpleBox: {
    borderColor: Colors.inkFaint,
  },
  activePurpleBox: {
    // 以前用 Colors.purple（= ink）：深色主题下 ink 是近白色，
    // 配上白色文字就是白底白字，选中的按钮整个看不见
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
  },
  purpleText: {
    color: Colors.inkSoft,
  },
  activePurpleText: {
    color: Colors.accentDark,
    fontWeight: '700',
  },
  greyText: {
    color: Colors.inkSoft,
  },
  disabledBox: {
    borderColor: Colors.inkSoft,
    backgroundColor: Colors.background,
  },
})
