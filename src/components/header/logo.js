import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { AppText } from '../common/app-text'

import { Colors, Fonts, Radius, Sizes, Spacing } from '../../styles'

const Logo = () => {
  const { t } = useTranslation()

  return (
    <View style={styles.container}>
      <AppText style={styles.logo}>{t('appName')}</AppText>
      <View style={styles.dot} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
    flexDirection: 'row',
  },
  dot: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.xs,
    height: 7,
    marginLeft: Spacing.xxs,
    marginTop: Spacing.xs,
    width: 7,
  },
  logo: {
    color: Colors.ink,
    ...Fonts.bold,
    fontSize: Sizes.title - 2,
    letterSpacing: -0.5,
    marginRight: Spacing.tiny / 2,
  },
})

export default Logo
