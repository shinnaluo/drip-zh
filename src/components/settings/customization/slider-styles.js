import { StyleSheet } from 'react-native'
import { Colors, Radius, Sizes, Spacing } from '../../../styles'

export const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: Sizes.base,
  },
  marker: {
    backgroundColor: Colors.turquoiseDark,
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
    backgroundColor: Colors.turquoiseDark,
  },
  disabledSliderAccentBackground: {
    backgroundColor: Colors.grey,
  },
  sliderBackground: {
    backgroundColor: Colors.turquoise,
  },
  disabledSliderBackground: {
    backgroundColor: Colors.greyLight,
  },
  markerOffsetY: Spacing.xs,
})
