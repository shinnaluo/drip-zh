import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, TouchableOpacity, View } from 'react-native'

import { changeDbEncryption } from '../../../db'

import AppPage from '../../common/app-page'
import { AppText } from '../../common/app-text'
import { Segment } from '../../common/segment'

import CreatePassword from './create'
import ChangePassword from './update'
import DeletePassword from './delete'

import {
  RELOCK_MINUTES_OPTIONS,
  hasEncryptionObservable,
  relockMinutesObservable,
  saveRelockMinutes,
} from '../../../local-storage'
import { useTranslation } from 'react-i18next'
import { Colors, Containers, Sizes, Spacing } from '../../../styles'

const PasswordSetting = ({ restartApp, navigate }) => {
  const { t } = useTranslation(null, { keyPrefix: 'password.createPassword' })

  const isPasswordSet = hasEncryptionObservable.value
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [isDeletingPassword, setIsDeletingPassword] = useState(false)
  const [relockMinutes, setRelockMinutes] = useState(
    relockMinutesObservable.value
  )

  const onChangeRelock = (minutes) => {
    setRelockMinutes(minutes)
    saveRelockMinutes(minutes)
  }

  const changeEncryptionAndRestart = async (hash) => {
    await changeDbEncryption(hash)
    await restartApp()
    navigate('Home')
  }

  return (
    <AppPage>
      <Segment title={t('title')} last={!isPasswordSet}>
        <AppText>
          {t(isPasswordSet ? 'textPasswordSet' : 'textPasswordNotSet')}
        </AppText>

        {!isPasswordSet && (
          <CreatePassword
            changeEncryptionAndRestart={changeEncryptionAndRestart}
          />
        )}

        {isPasswordSet && !isDeletingPassword && (
          <ChangePassword
            onStartChange={() => setIsChangingPassword(true)}
            onCancelChange={() => setIsChangingPassword(false)}
            changeEncryptionAndRestart={changeEncryptionAndRestart}
          />
        )}

        {isPasswordSet && !isChangingPassword && (
          <DeletePassword
            onStartDelete={() => setIsDeletingPassword(true)}
            onCancelDelete={() => setIsDeletingPassword(false)}
            changeEncryptionAndRestart={changeEncryptionAndRestart}
          />
        )}
      </Segment>

      {isPasswordSet && (
        <Segment title={t('relockTitle')} last>
          <AppText style={styles.relockHint}>{t('relockHint')}</AppText>
          <View style={styles.options}>
            {RELOCK_MINUTES_OPTIONS.map((minutes) => {
              const isActive = minutes === relockMinutes

              return (
                <TouchableOpacity
                  key={minutes}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isActive }}
                  onPress={() => onChangeRelock(minutes)}
                  style={[styles.box, isActive && styles.boxActive]}
                >
                  <AppText style={[styles.text, isActive && styles.textActive]}>
                    {minutes === 0
                      ? t('relockImmediately')
                      : t('relockMinutesOption', { minutes })}
                  </AppText>
                </TouchableOpacity>
              )
            })}
          </View>
        </Segment>
      )}
    </AppPage>
  )
}

PasswordSetting.propTypes = {
  navigate: PropTypes.func,
  restartApp: PropTypes.func,
}

const styles = StyleSheet.create({
  box: {
    ...Containers.box,
    marginLeft: 0,
    marginBottom: Spacing.xs,
  },
  boxActive: {
    ...Containers.boxActive,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  relockHint: {
    color: Colors.inkFaint,
    fontSize: Sizes.small,
    lineHeight: 19,
    marginBottom: Spacing.sm,
    marginTop: Spacing.xxs,
  },
  text: {
    color: Colors.inkSoft,
  },
  textActive: {
    color: Colors.accentDark,
    fontWeight: '700',
  },
})

export default PasswordSetting
