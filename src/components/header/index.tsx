import React from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'

import Logo from './logo'
import HamburgerMenu from './hamburger-menu'

import { Colors, Containers, Spacing } from '../../styles'

interface StaticHeaderProps {
  isStatic: true
  navigate?: never
}

interface NavigableHeaderProps {
  isStatic?: false
  navigate: (page: string) => void
}

type HeaderProps = StaticHeaderProps | NavigableHeaderProps

const Header = ({ isStatic, navigate }: HeaderProps) => {
  const { top } = useSafeAreaInsets()
  const { t } = useTranslation()

  return (
    <View style={[styles.header, { paddingTop: Spacing.base + top }]}>
      {isStatic ? (
        <Logo />
      ) : (
        <>
          <TouchableOpacity
            accessibilityLabel={t('header.goHome')}
            accessibilityRole="button"
            onPress={() => navigate('Home')}
          >
            <Logo />
          </TouchableOpacity>
          <HamburgerMenu navigate={navigate} />
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: Colors.background,
    padding: Spacing.base,
    paddingBottom: Spacing.sm,
    ...Containers.rowContainer,
  },
})

export default Header
