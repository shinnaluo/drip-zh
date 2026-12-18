import React, { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { AppState, StyleSheet, View } from 'react-native'
import i18n from '../i18n/i18n'

import {
  getLicenseFlag,
  initializeSettings,
  hasEncryptionObservable,
  relockMinutesObservable,
  saveEncryptionFlag,
} from '../local-storage'
import { closeDb, openDb } from '../db'
import { applyThemeMode, loadThemeMode } from '../theme'
import { Colors, Sizes, Spacing } from '../styles'
import { syncCalendarLocaleWithLanguage } from './helpers/calendar'

import App from './app'
import { AppText } from './common/app-text'
import AppLoadingView from './common/app-loading'
import AppStatusBar from './common/app-status-bar'
import { ErrorBoundary } from './common/error-boundary'
import AcceptLicense from './accept-license'
import PasswordPrompt from './password-prompt'

// 退到后台超过这个时长就重新上锁（设了应用密码才生效）。
// 时长可在「设置 → 应用密码 → 自动重新上锁」里改，0 表示立即上锁。
const relockMs = () => relockMinutesObservable.value * 60 * 1000

export default function AppWrapper() {
  const [isLoading, setIsLoading] = useState(true)
  const [isLicenseAccepted, setIsLicenseAccepted] = useState(false)
  const [isDbEncrypted, setIsDbEncrypted] = useState(false)
  const [dbSession, setDbSession] = useState(0)
  // 初始化失败时给出可见的错误信息，避免一直卡在转圈画面
  const [initError, setInitError] = useState(null)

  const checkIsLicenseAccepted = async () => {
    const isLicenseFlagSet = await getLicenseFlag()
    setIsLicenseAccepted(isLicenseFlagSet)
  }

  const loadLanguage = async () => {
    // 只保留中文包，历史安装里存的 en-US / de-DE 一律回落中文
    await i18n.changeLanguage('zh-CN')
  }

  const applyStoredTheme = async () => {
    applyThemeMode(await loadThemeMode())
  }

  const checkIsDbEncrypted = async () => {
    const isEncrypted = !(await openDb())
    if (isEncrypted) setIsDbEncrypted(true)
    else setDbSession((session) => session + 1)
    await saveEncryptionFlag(isEncrypted)
  }

  const prepareApp = useCallback(async () => {
    try {
      await Promise.all([
        checkIsLicenseAccepted(),
        loadLanguage(),
        applyStoredTheme(),
        // 设置必须在首屏渲染前读回来：observable 的初始化是不等待的，
        // 否则首屏会先按默认值画一遍（模式、生育力追踪、孕期都是默认值）
        initializeSettings(),
        checkIsDbEncrypted(),
      ])
    } catch (error) {
      setInitError(error instanceof Error ? error.message : String(error))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const unsubscribeCalendarLocale = syncCalendarLocaleWithLanguage()
    prepareApp()

    let backgroundedAt = null
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        backgroundedAt = Date.now()
        return
      }
      if (state !== 'active' || !backgroundedAt) return
      const awayFor = Date.now() - backgroundedAt
      backgroundedAt = null
      // 没设密码就不用锁，否则每次切出去接个电话都要重输
      if (awayFor < relockMs()) return
      if (!hasEncryptionObservable.value) return
      // 先让界面切到口令页（App 会卸载，Realm 监听随之解绑），
      // 再关连接；反过来的话解绑时拿到的是已失效的 Results
      setIsDbEncrypted(true)
      setTimeout(() => closeDb(), 0)
    })

    return () => {
      unsubscribeCalendarLocale()
      subscription.remove()
    }
  }, [prepareApp])

  const renderContent = () => {
    if (isLoading) return <AppLoadingView />

    if (initError) return <AppInitError message={initError} />

    if (!isLicenseAccepted) {
      return <AcceptLicense setLicense={() => setIsLicenseAccepted(true)} />
    }

    if (isDbEncrypted) {
      return <PasswordPrompt enableShowApp={() => setIsDbEncrypted(false)} />
    }

    return <App key={dbSession} restartApp={checkIsDbEncrypted} />
  }

  const showStatusBar = !isLoading && isLicenseAccepted
  const isMenuShown = showStatusBar && !isDbEncrypted

  return (
    <SafeAreaProvider>
      <SafeAreaView
        edges={[
          ...(showStatusBar ? [] : ['top']),
          ...(isMenuShown ? [] : ['bottom']),
          'left',
          'right',
        ]}
        style={styles.container}
      >
        {showStatusBar && <AppStatusBar />}
        <ErrorBoundary>{renderContent()}</ErrorBoundary>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

function AppInitError({ message }) {
  return (
    <View style={styles.errorContainer}>
      <AppText style={styles.errorTitle}>
        {i18n.t('app.initError.title')}
      </AppText>
      <AppText style={styles.errorMessage}>{message}</AppText>
      <AppText style={styles.errorHint}>{i18n.t('app.initError.hint')}</AppText>
    </View>
  )
}

AppInitError.propTypes = {
  message: PropTypes.string,
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  errorTitle: {
    color: Colors.ink,
    fontSize: Sizes.base,
    fontWeight: 'bold',
    marginBottom: Spacing.small,
  },
  errorMessage: {
    color: Colors.inkSoft,
    fontSize: Sizes.small + 1,
    marginBottom: Spacing.small,
  },
  errorHint: {
    color: Colors.inkFaint,
    fontSize: Sizes.small,
  },
})
