import React, { useState } from 'react'
import { Modal, StyleSheet, TouchableOpacity, View } from 'react-native'
import PropTypes from 'prop-types'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AppText } from '../common/app-text'

import AppIcon from '../common/app-icon'
import CloseIcon from '../common/close-icon'

import { Colors, Radius, Spacing, Typography } from '../../styles'
import { HIT_SLOP } from '../../config'
import { useTranslation } from 'react-i18next'

const settingsMenuItems = [
  { labelKey: 'home', componentName: 'Home' },
  { labelKey: 'settings', componentName: 'SettingsMenu' },
  { labelKey: 'about', componentName: 'About' },
  { labelKey: 'license', componentName: 'License' },
  { labelKey: 'privacyPolicy', componentName: 'PrivacyPolicy' },
]

const HamburgerMenu = ({ navigate }) => {
  const [isOpen, setIsOpen] = useState(false)
  const closeMenu = () => setIsOpen(false)
  const { top } = useSafeAreaInsets()

  // 不再用 keyPrefix：这个组件还要念「打开菜单」，而它是 header.* 下的键。
  // 带前缀时 t('header.openMenu') 会被拼成 sideMenu.menuItems.header.openMenu，
  // 查不到就退回键名，读屏会直接念出英文 openMenu。
  const { t } = useTranslation()

  if (!isOpen)
    return (
      <TouchableOpacity
        accessibilityLabel={t('header.openMenu')}
        accessibilityRole="button"
        onPress={() => setIsOpen(true)}
        hitSlop={HIT_SLOP}
      >
        <AppIcon name="dots-three-vertical" color={Colors.accent} />
      </TouchableOpacity>
    )

  function onPress(componentName) {
    closeMenu()
    navigate(componentName)
  }

  return (
    <Modal animationType="fade" onRequestClose={closeMenu} transparent>
      {/* 背景遮罩只是「点外面关掉」，读屏不该把它念成一个没有名字的按钮 */}
      <TouchableOpacity
        accessibilityElementsHidden
        importantForAccessibility="no"
        onPress={closeMenu}
        style={styles.blackBackground}
      />
      <View style={[styles.menu, { paddingTop: top }]}>
        <View style={styles.iconContainer}>
          {/* 以前写死黑色：深色主题下面板是深色，× 直接看不见 */}
          <CloseIcon onClose={closeMenu} />
        </View>
        {settingsMenuItems.map(({ labelKey, componentName }) => (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => onPress(componentName)}
            key={labelKey}
          >
            <AppText style={styles.menuItem}>
              {t(`sideMenu.menuItems.${labelKey}`)}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>
    </Modal>
  )
}

export default HamburgerMenu

HamburgerMenu.propTypes = {
  navigate: PropTypes.func,
}

const styles = StyleSheet.create({
  blackBackground: {
    backgroundColor: Colors.ink,
    flex: 1,
    opacity: 0.32,
  },
  iconContainer: {
    alignSelf: 'flex-end',
    marginBottom: Spacing.base,
  },
  menu: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.surface,
    borderBottomLeftRadius: Radius.xl,
    borderTopLeftRadius: Radius.xl,
    height: '100%',
    padding: Spacing.base,
    position: 'absolute',
    width: '72%',
  },
  menuItem: {
    ...Typography.subtitle,
    color: Colors.ink,
    paddingVertical: Spacing.sm,
  },
})
