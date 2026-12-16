import React from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppIcon from './app-icon'

import { HIT_SLOP } from '../../config'
import { Colors, Spacing } from '../../styles'

const CloseIcon = ({ onClose, color, ...props }) => {
  const { t } = useTranslation()

  return (
    <TouchableOpacity
      accessibilityLabel={t('modalWithInfo.close')}
      accessibilityRole="button"
      hitSlop={HIT_SLOP}
      onPress={onClose}
      style={styles.container}
      {...props}
    >
      <AppIcon name="cross" color={color ? color : Colors.ink} />
    </TouchableOpacity>
  )
}

CloseIcon.propTypes = {
  onClose: PropTypes.func.isRequired,
  color: PropTypes.string,
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    marginBottom: Spacing.base,
  },
})

export default CloseIcon
