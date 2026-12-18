import React, { useState } from 'react'
import PropTypes from 'prop-types'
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
    <AppPage>
      <AppText>{t('hint')}</AppText>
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
