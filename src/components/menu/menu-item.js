import React, { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { Animated, StyleSheet, Text, TouchableOpacity } from 'react-native'

import Icon from '../common/menu-icon'
import AppIcon from '../common/app-icon'

import { Colors, Fonts, Radius, Sizes, Spacing } from '../../styles'

const MenuItem = ({ isActive, icon, label, onPress }) => {
  const testID = isActive ? 'activeMenuItem' : `menuItem${label}`
  const highlight = useRef(new Animated.Value(isActive ? 1 : 0)).current

  useEffect(() => {
    Animated.timing(highlight, {
      toValue: isActive ? 1 : 0,
      duration: 140,
      useNativeDriver: true,
    }).start()
  }, [highlight, isActive])

  return (
    <TouchableOpacity
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
      activeOpacity={0.7}
      onPress={onPress}
      style={styles.button}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.buttonActive, { opacity: highlight }]}
      />
      {/* Menu.ttf 只有日历/图表/统计三个字形，首页与设置复用 Entypo */}
      {icon === 'home' || icon === 'settings' ? (
        <AppIcon
          name={icon === 'home' ? 'home' : 'cog'}
          size={Sizes.menuIcon}
          color={isActive ? Colors.accent : Colors.inkFaint}
        />
      ) : (
        <Icon name={icon} isActive={isActive} />
      )}
      {/* 悬浮胶囊高度固定，底栏文字跟着系统字体放大就会溢出按钮 */}
      <Text
        maxFontSizeMultiplier={1.2}
        testID={testID}
        style={[styles.text, isActive && styles.textActive]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </TouchableOpacity>
  )
}

MenuItem.propTypes = {
  isActive: PropTypes.bool.isRequired,
  icon: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  onPress: PropTypes.func.isRequired,
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: Radius.lg,
    flex: 1,
    justifyContent: 'center',
    marginHorizontal: Spacing.xxs,
    paddingVertical: Spacing.xs,
  },
  buttonActive: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.accentWash,
    borderRadius: Radius.lg,
  },
  text: {
    ...Fonts.main,
    color: Colors.inkFaint,
    fontSize: Sizes.caption,
    letterSpacing: 0.3,
    marginTop: Spacing.xxs,
  },
  textActive: {
    ...Fonts.bold,
    color: Colors.accentDark,
  },
})

export default MenuItem
