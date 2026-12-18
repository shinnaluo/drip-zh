import React from 'react'
import { Linking, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppPage from '../common/app-page'
import { AppText } from '../common/app-text'
import AppLink from '../common/app-link'
import { getLinks } from '../../common/links'
import { APP_VERSION } from '../../version'
import { Segment } from '../common/segment'
import Button from '../common/button'
import { Spacing } from '../../styles'

// 「关于」页以前把用户往上游团队送：邮件是德国的邮箱、网站和 FAQ 是
// dripapp.org、捐助是 ko-fi 上的上游账号。这个分支只在本机跑，
// 没有客服也没有募捐，所以只留「本分支是什么」和「源码在哪」。
const AboutSection = () => {
  const { t } = useTranslation(null, { keyPrefix: 'sideMenu.about' })
  const links = getLinks()

  return (
    <AppPage title={t('title')}>
      <Segment>
        <AppText>{t('intro.text')}</AppText>
        <AppText style={styles.marginTop}>{t('intro.branch')}</AppText>
        <Button block onPress={() => Linking.openURL(links.source.url)}>
          {t('intro.source')}
        </Button>
      </Segment>
      <Segment title={t('philosophy.title')}>
        <AppText>{t('philosophy.text')}</AppText>
      </Segment>
      <Segment title={t('credits.title')}>
        <AppText>
          {t('credits.text')}{' '}
          <AppLink url={links.flaticon.url}>flaticon</AppLink>.{' '}
        </AppText>
        <AppText>
          {t('credits.madeBy')}{' '}
          <AppLink url={links.smashicons.url}>smashicons</AppLink>,{' '}
          <AppLink url={links.pause08.url}>pause08</AppLink>,{' '}
          <AppLink url={links.kazachek.url}>kazachek</AppLink>,{' '}
          <AppLink url={links.freepik.url}>freepik</AppLink>.
        </AppText>
        <AppText style={styles.marginTop}>{t('credits.upstream')}</AppText>
      </Segment>
      <Segment title={t('version.title')} last>
        <AppText>{APP_VERSION}</AppText>
      </Segment>
    </AppPage>
  )
}

const styles = StyleSheet.create({
  marginTop: {
    marginTop: Spacing.base,
  },
})

export default AboutSection
