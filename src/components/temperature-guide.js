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
      {/* 这些段落以前直接挂在 AppPage 下（它本身没有内边距），
          正文左右都贴着屏幕边，和全站 16 的内缩对不上 */}
      <View style={styles.body} testID="temperatureGuideBody">
        {sections.map((section) => (
          <View key={section} style={styles.section}>
            <AppText style={styles.subtitle}>{t(`${section}.title`)}</AppText>
            {t(`${section}.body`)
              .split('\n')
              .filter((line) => line.trim().length > 0)
              .map((line) => (
                <AppText key={line} style={styles.paragraph}>
                  {line}
                </AppText>
              ))}
          </View>
        ))}
        <Footnote>{t('source')}</Footnote>
      </View>
    </AppPage>
  )
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: Spacing.base,
  },
  section: {
    marginBottom: Spacing.base,
  },
  subtitle: {
    ...Typography.subtitle,
    color: Colors.ink,
    marginBottom: Spacing.tiny,
  },
  paragraph: {
    ...Typography.mainText,
    marginBottom: Spacing.tiny,
  },
})

export default TemperatureGuide
