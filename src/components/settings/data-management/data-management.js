import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { AppText } from '../../common/app-text'
import { Segment } from '../../common/segment'
import Button from '../../common/button'

import AppLoadingView from '../../common/app-loading'
import AppPage from '../../common/app-page'
import DeleteData from './delete-data'
import ImportData from './import-data'
import BackupList from './backup-list'
import ExportData from './export-data'
import { Colors, Sizes, Spacing } from '../../../styles'

const DataManagement = ({ navigate }) => {
  const { t } = useTranslation(null, { keyPrefix: 'sideMenu.settings.data' })
  const [isLoading, setIsLoading] = useState(false)

  const [isPasswordConfirmationOpen, setIsPasswordConfirmationOpen] =
    useState(false)

  const openPasswordConfirmation = () => {
    setIsPasswordConfirmationOpen(true)
  }

  const closePasswordConfirmation = () => {
    setIsPasswordConfirmationOpen(false)
  }

  if (isLoading) return <AppLoadingView />

  return (
    <AppPage title={t('title')}>
      {/* 这段说明以前裸放在卡片外面：左右都贴着屏幕边、下面紧粘着卡片，
          和全部内缩 16 的卡片对不上；现在包一层，边距和卡片一致 */}
      <View style={styles.hintBlock}>
        <AppText style={styles.hint}>{t('hint')}</AppText>
      </View>
      <ExportData
        closePasswordConfirmation={closePasswordConfirmation}
        setIsLoading={setIsLoading}
      />
      <ImportData
        closePasswordConfirmation={closePasswordConfirmation}
        setIsLoading={setIsLoading}
      />
      <BackupList setIsLoading={setIsLoading} />
      <Segment title={t('noteSearch.entryTitle')}>
        <AppText>{t('noteSearch.entryText')}</AppText>
        <Button
          block
          variant="secondary"
          onPress={() => navigate('NoteSearch')}
        >
          {t('noteSearch.entryButton')}
        </Button>
      </Segment>
      <DeleteData
        openPasswordConfirmation={openPasswordConfirmation}
        closePasswordConfirmation={closePasswordConfirmation}
        isPasswordConfirmationOpen={isPasswordConfirmationOpen}
        setIsLoading={setIsLoading}
      />
    </AppPage>
  )
}

DataManagement.propTypes = {
  navigate: PropTypes.func.isRequired,
}

export default DataManagement

const styles = StyleSheet.create({
  hintBlock: {
    marginHorizontal: Spacing.base,
    marginBottom: Spacing.base,
  },
  hint: {
    color: Colors.inkSoft,
    fontSize: Sizes.small + 1,
    lineHeight: 21,
  },
})
