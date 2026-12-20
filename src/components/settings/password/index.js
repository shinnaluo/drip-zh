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
import i18n from '../../../i18n/i18n'
import { showDialog } from '../../common/dialog'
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

  // 换密钥失败时 changeDbEncryption 会把旧库改回来（数据不动），
  // 但 Realm 连接已经关了：不重启的话，之后每个页面读数据都会抛错，
  // 而用户这边只看到「点了保存没反应」，还以为密码改好了
  const changeEncryptionAndRestart = async (hash) => {
    try {
      await changeDbEncryption(hash)
    } catch {
      showDialog(t('changeFailed.title'), t('changeFailed.message'), [
        {
          text: i18n.t('password.createPassword.changeFailed.restart'),
          onPress: restartApp,
        },
      ])
      return
    }
    await restartApp()
    navigate('Home')
  }

  return (
    <AppPage title={t('pageTitle')}>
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
