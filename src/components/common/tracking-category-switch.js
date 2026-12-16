import React from 'react'
import { Platform, StyleSheet, Switch, View } from 'react-native'
import PropTypes from 'prop-types'

import { AppText } from './app-text'

import DripIcon from '../../assets/icons/drip-icons'
import { getSymptomIcon } from '../helpers/symptom-icon'
import { Colors, Containers, Radius, Sizes, Spacing } from '../../styles'

const TrackingCategorySwitch = ({ onToggle, symptom, text, value }) => {
  const trackColor = { false: Colors.greyLight, true: Colors.accent }
  const iconColor = value ? Colors.accent : Colors.inkFaint

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <View style={[styles.iconChip, !value && styles.iconChipMuted]}>
          <DripIcon
            color={iconColor}
            name={getSymptomIcon(symptom)}
            size={Sizes.title}
          />
        </View>
      </View>
      <View style={styles.textContainer}>
        <AppText>{text}</AppText>
      </View>
      <Switch
        onValueChange={onToggle}
        style={styles.appSwitch}
        value={value}
        trackColor={trackColor}
      />
    </View>
  )
}

TrackingCategorySwitch.propTypes = {
  onToggle: PropTypes.func.isRequired,
  symptom: PropTypes.string,
  text: PropTypes.string,
  value: PropTypes.bool,
}

const styles = StyleSheet.create({
  container: {
    ...Containers.rowContainer,
    marginVertical: Spacing.tiny,
  },
  iconChip: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.surface,
    borderColor: Colors.accentSoft,
    borderRadius: Radius.md,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  iconChipMuted: {
    borderColor: Colors.border,
  },
  iconContainer: {
    flex: 1,
    marginRight: Spacing.tiny,
  },
  textContainer: {
    flex: 5,
  },
  appSwitch: {
    flex: 2,
    transform:
      Platform.OS === 'ios'
        ? [{ scaleX: 0.8 }, { scaleY: 0.8 }]
        : [{ scaleX: 1 }, { scaleY: 1 }],
  },
})
export default TrackingCategorySwitch
