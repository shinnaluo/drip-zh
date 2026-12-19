import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native'
import { SHA512 } from 'jshashes'

import AppTextInput from '../../common/app-text-input'
import Button from '../../common/button'

import { openDb } from '../../../db'
import { Containers } from '../../../styles'
import { useTranslation } from 'react-i18next'
import { showDialog } from '../../common/dialog'

const ConfirmWithPassword = ({ onSuccess, onCancel }) => {
  const { t } = useTranslation()
  const [password, setPassword] = useState(null)

  const checkPassword = async () => {
    const hash = new SHA512().hex(password)
    // openDb 用「返回 false」表示密钥不对（解锁页也是这么判的），不是抛异常。
    // 以前这里只写 catch，等于把 false 当成功：输错当前密码照样进入
    // 「设置新密码」，删除密码那一步更是输什么都放行。
    let isUnlocked = false
    try {
      isUnlocked = await openDb(hash)
    } catch {
      isUnlocked = false
    }
    if (!isUnlocked) {
      onIncorrectPassword()
      return
    }
    onSuccess()
  }

  const onIncorrectPassword = () => {
    showDialog(
      t('password.incorrectPasswordDialog.title'),
      t('password.incorrectPasswordDialog.text'),
      [
        {
          text: t('shared.cancel'),
          onPress: onCancel,
          style: 'cancel',
        },
        {
          text: t('shared.tryAgain'),
          onPress: () => setPassword(null),
        },
      ]
    )
  }

  const isPassword = password !== null

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={150}>
      <AppTextInput
        onChangeText={setPassword}
        placeholder={t('password.unlockApp.placeholder')}
        value={password}
        secureTextEntry
      />
      <View style={styles.container}>
        <Button variant="secondary" onPress={onCancel} style={styles.rowItem}>
          {t('shared.cancel')}
        </Button>
        <Button
          disabled={!isPassword}
          onPress={checkPassword}
          style={styles.rowItem}
        >
          {t('shared.confirmToProceed')}
        </Button>
      </View>
    </KeyboardAvoidingView>
  )
}

ConfirmWithPassword.propTypes = {
  onSuccess: PropTypes.func,
  onCancel: PropTypes.func,
}

const styles = StyleSheet.create({
  container: {
    ...Containers.buttonRow,
  },
  rowItem: {
    ...Containers.buttonRowItem,
  },
})

export default ConfirmWithPassword
