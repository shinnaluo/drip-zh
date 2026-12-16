import React, { useEffect, useState } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppPage from '../../common/app-page'
import { AppText } from '../../common/app-text'

import { Colors, Containers, Sizes, Spacing } from '../../../styles'
import {
  applyThemeMode,
  loadThemeMode,
  saveThemeMode,
  ThemeMode,
} from '../../../theme'

const options: ThemeMode[] = ['system', 'light', 'dark']

export const AppearanceSetting = () => {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'sideMenu.settings.appearance',
  })
  const [mode, setMode] = useState<ThemeMode>('system')

  useEffect(() => {
    loadThemeMode().then(setMode)
  }, [])

  const onPress = (next: ThemeMode) => {
    setMode(next)
    saveThemeMode(next)
    applyThemeMode(next)
  }

  return (
    <AppPage title={t('title')}>
      <View style={styles.container}>
        <AppText style={styles.hint}>{t('hint')}</AppText>
        <View style={styles.options}>
          {options.map((option) => {
            const isActive = option === mode

            return (
              <TouchableOpacity
                key={option}
                onPress={() => onPress(option)}
                style={[styles.box, isActive && styles.boxActive]}
              >
                <AppText style={[styles.text, isActive && styles.textActive]}>
                  {t(option)}
                </AppText>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>
    </AppPage>
  )
}

const styles = StyleSheet.create({
  box: {
    ...Containers.box,
    marginLeft: 0,
    paddingHorizontal: Spacing.base + 4,
  },
  boxActive: {
    ...Containers.boxActive,
  },
  container: {
    paddingHorizontal: Spacing.base,
  },
  hint: {
    color: Colors.inkFaint,
    fontSize: Sizes.small,
    lineHeight: 20,
    marginBottom: Spacing.tiny,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  text: {
    color: Colors.inkSoft,
  },
  textActive: {
    color: Colors.accentDark,
    fontWeight: '700',
  },
})

export default AppearanceSetting
