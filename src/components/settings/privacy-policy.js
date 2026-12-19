import React from 'react'
import { useTranslation } from 'react-i18next'

import AppPage from '../common/app-page'
import { AppText } from '../common/app-text'
import { Segment } from '../common/segment'

// 不再自己排版小标题：和其余页面一样交给 Segment 的 title
// （自己那套 fontSize/颜色和卡片标题字号对不上，且五张卡都传 last，
// 卡片之间的 16pt 间隔被抹平，整页糊成一整块）

const PrivacyPolicy = () => {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.privacyPolicy',
  })
  const sections = [
    'information',
    'intro',
    'dataUse',
    'permissions',
    'transparency',
  ]

  return (
    <AppPage title={t('title')}>
      {sections.map((sectionItem) => (
        <Segment key={sectionItem} title={t(`${sectionItem}.title`)}>
          <AppText>{t(`${sectionItem}.text`)}</AppText>
        </Segment>
      ))}
      <Segment last key="privacyPolicy.lastUpdated">
        <AppText>{t('lastUpdated.text')}</AppText>
      </Segment>
    </AppPage>
  )
}

export default PrivacyPolicy
