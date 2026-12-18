import { StyleSheet } from 'react-native'
import { Colors, Radius, Sizes, Spacing } from '../../../styles'

export const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: Sizes.base,
  },
  marker: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.pill,
    elevation: 4,
    height: Sizes.subtitle,
    width: Sizes.subtitle,
  },
  slider: {
    borderRadius: Radius.xl,
    height: Sizes.small,
    paddingTop: Sizes.base,
  },
  sliderAccentBackground: {
    backgroundColor: Colors.accent,
  },
  disabledSliderAccentBackground: {
    backgroundColor: Colors.inkSoft,
  },
  sliderBackground: {
    backgroundColor: Colors.accentSoft,
  },
  disabledSliderBackground: {
    backgroundColor: Colors.inkFaint,
  },
  markerOffsetY: Spacing.xs,
})
