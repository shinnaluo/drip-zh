import React, { ComponentType, ReactNode } from 'react'
import { Platform, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppPageJs from './app-page'
import { AppText } from './app-text'
import Button from './button'
import { Segment } from './segment'

import { version } from '../../../package.json'
import { Colors, Sizes } from '../../styles'

// The shared components are plain JS, so TypeScript infers every destructured
// prop as required. Re-typing them here keeps that inference out of the JSX
// below without adding declarations next to the JS files.
const AppPage = AppPageJs as ComponentType<{
  children?: ReactNode
  title?: string
}>
const osNames: Record<string, string> = {
  android: 'Android',
  ios: 'iOS',
}

type Props = {
  error?: Error | null
  onRetry: () => void
}

export const ErrorView = ({ error, onRetry }: Props) => {
  const { t } = useTranslation()

  const platform = `${osNames[Platform.OS] ?? Platform.OS} ${Platform.Version}`
  const message = error ? String(error.message || error) : ''

  return (
    <AppPage title={t('errorBoundary.title')}>
      <Segment>
        <AppText>{t('errorBoundary.intro')}</AppText>
        <Button block onPress={onRetry}>
          {t('errorBoundary.retry')}
        </Button>
      </Segment>
      <Segment title={t('errorBoundary.contact.title')}>
        <AppText>{t('errorBoundary.contact.text')}</AppText>
      </Segment>
      <Segment title={t('errorBoundary.details.title')} last>
        <AppText selectable style={styles.detail}>
          {t('errorBoundary.details.version')}: {version}
        </AppText>
        <AppText selectable style={styles.detail}>
          {t('errorBoundary.details.platform')}: {platform}
        </AppText>
        <AppText selectable style={styles.detail}>
          {t('errorBoundary.details.message')}: {message}
        </AppText>
      </Segment>
    </AppPage>
  )
}

const styles = StyleSheet.create({
  detail: {
    color: Colors.inkSoft,
    fontSize: Sizes.small,
  },
})
