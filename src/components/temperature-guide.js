import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppPage from './common/app-page'
import { AppText } from './common/app-text'
import Footnote from './common/footnote'

import { Colors, Spacing, Typography } from '../styles'

const sections = ['when', 'how', 'disturbances', 'reading', 'caveat']

const TemperatureGuide = () => {
  const { t } = useTranslation(null, { keyPrefix: 'temperatureGuide' })

  return (
    <AppPage title={t('title')}>
      {sections.map((section) => (
        <View key={section} style={styles.section}>
          <AppText style={styles.subtitle}>{t(`${section}.title`)}</AppText>
          {t(`${section}.body`)
            .split('\n')
            .filter((line) => line.trim().length > 0)
            .map((line) => (
              <AppText key={line} style={styles.body}>
                {line}
              </AppText>
            ))}
        </View>
      ))}
      <Footnote>{t('source')}</Footnote>
    </AppPage>
  )
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.base,
  },
  subtitle: {
    ...Typography.subtitle,
    color: Colors.purple,
    marginBottom: Spacing.tiny,
  },
  body: {
    ...Typography.mainText,
    marginBottom: Spacing.tiny,
  },
})

export default TemperatureGuide
