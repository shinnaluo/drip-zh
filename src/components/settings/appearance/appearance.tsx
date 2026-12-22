import React, { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppPage from '../../common/app-page'
import { AppText } from '../../common/app-text'
import SelectTabGroup from '../../cycle-day/select-tab-group'
import InterfaceEffects from './interface-effects'

import { Colors, Spacing, Typography } from '../../../styles'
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
    if (next === mode) return
    setMode(next)
    saveThemeMode(next)
    applyThemeMode(next)
  }

  // 三个选项和「使用模式」共用同一个分段组件：以前这里是手抄的一套
  // TouchableOpacity，边框、内边距、选中态都和别处对不上
  const buttons = options.map((option) => ({
    label: t(option),
    value: option,
  }))

  return (
    <AppPage title={t('title')}>
      <View style={styles.container}>
        <AppText style={styles.hint}>{t('hint')}</AppText>
        <SelectTabGroup
          activeButton={mode}
          buttons={buttons}
          onSelect={onPress}
        />
      </View>
      <View style={styles.container}>
        <InterfaceEffects />
      </View>
    </AppPage>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.base,
  },
  hint: {
    ...Typography.hint,
    color: Colors.inkFaint,
    marginBottom: Spacing.tiny,
  },
})

export default AppearanceSetting
