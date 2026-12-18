import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native'
import { SHA512 } from 'jshashes'

import AppPage from './common/app-page'
import AppTextInput from './common/app-text-input'
import Button from './common/button'
import Header from './header'

import { saveEncryptionFlag } from '../local-storage'
import { deleteDbAndOpenNew, openDb } from '../db'
import { Spacing } from '../styles'
import { useTranslation } from 'react-i18next'
import { showDialog } from './common/dialog'

const PasswordPrompt = ({ enableShowApp }) => {
  const [password, setPassword] = useState(null)

  const { t } = useTranslation(null, { keyPrefix: 'password' })

  const isPasswordEntered = Boolean(password)

  const cancelButton = {
    text: t('forgotPasswordDialog.cancel'),
    style: 'cancel',
  }

  const unlockApp = async () => {
    const hash = new SHA512().hex(password)
    const connected = await openDb(hash)

    if (!connected) {
      showDialog(
        t('incorrectPasswordDialog.title'),
        t('incorrectPasswordDialog.text'),
        [
          {
            text: t('incorrectPasswordDialog.tryAgain'),
            onPress: () => setPassword(null),
          },
        ]
      )
      return
    }
    enableShowApp()
  }

  const onDeleteDataConfirmation = async () => {
    await deleteDbAndOpenNew()
    await saveEncryptionFlag(false)
    enableShowApp()
  }

  const onDeleteData = () => {
    showDialog(t('deleteDataDialog.title'), t('deleteDataDialog.text'), [
      cancelButton,
      {
        // 这一步真的会删库：跟「清空所有数据」一样用 danger，
        // 别让「是的，我确定」长得和普通确认一样
        text: t('deleteDataDialog.confirm'),
        style: 'destructive',
        onPress: onDeleteDataConfirmation,
      },
    ])
  }

  const onConfirmDeletion = async () => {
    showDialog(
      t('forgotPasswordDialog.title'),
      t('forgotPasswordDialog.text'),
      [
        cancelButton,
        {
          text: t('forgotPasswordDialog.confirm'),
          onPress: onDeleteData,
        },
      ]
    )
  }

  return (
    <>
      <Header isStatic />
      <AppPage contentContainerStyle={styles.contentContainer}>
        <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={150}>
          <AppTextInput
            onChangeText={setPassword}
            secureTextEntry
            placeholder={t('unlockApp.placeholder')}
          />
          <View style={styles.containerButtons}>
            <Button
              variant="secondary"
              style={styles.forgotButton}
              onPress={onConfirmDeletion}
            >
              {t('unlockApp.forgotPassword')}
            </Button>
            <Button disabled={!isPasswordEntered} onPress={unlockApp}>
              {t('unlockApp.title')}
            </Button>
          </View>
        </KeyboardAvoidingView>
      </AppPage>
    </>
  )
}

PasswordPrompt.propTypes = {
  enableShowApp: PropTypes.func.isRequired,
}

const styles = StyleSheet.create({
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    marginHorizontal: Spacing.base,
  },
  containerButtons: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: Spacing.base,
    rowGap: Spacing.tiny,
    alignItems: 'flex-start',
  },
})

export default PasswordPrompt
