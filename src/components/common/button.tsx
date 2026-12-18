import React, { ComponentProps, ReactNode } from 'react'
import {
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native'

import AppIcon from './app-icon'
import { AppText } from './app-text'

import { Colors, Fonts, Radius, Sizes } from '../../styles'
import { scale } from '../../common/scale-utils'

interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  children?: ReactNode
  disabled?: boolean
  iconName?: ComponentProps<typeof AppIcon>['name']
  size?: 'medium' | 'large'
  // danger 给「删除并导入」这类不可撤销的动作：比确认键深一档，
  // 之前危险动作和普通确认长得一模一样，点错一次就清库
  variant?: 'primary' | 'secondary' | 'danger'
  // 卡片里的动作按钮铺满一行：宽度由文字撑开时，
  // 同一张卡片里并排/上下两枚按钮会一宽一窄，看着像没对齐
  block?: boolean
  style?: StyleProp<ViewStyle>
}

const Button = ({
  children,
  disabled,
  iconName,
  size = 'medium',
  variant = 'primary',
  block,
  onPress,
  testID,
  style,
  ...props
}: ButtonProps) => {
  const stylesForVariant = stylesByVariant[variant]
  const stylesForSize = stylesBySize[size]

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        baseStyles.button,
        block && baseStyles.buttonBlock,
        stylesForVariant.button,
        stylesForSize.button,
        pressed && baseStyles.buttonPressed,
        disabled && stylesForVariant.buttonDisabled,
        style,
      ]}
      {...props}
    >
      {({ pressed }) => (
        <>
          <AppText
            style={[
              stylesForVariant.label,
              stylesForSize.label,
              pressed && baseStyles.labelPressed,
              disabled && stylesForVariant.labelDisabled,
            ]}
          >
            {children}
          </AppText>
          {iconName && (
            <AppIcon
              color={variant === 'primary' ? Colors.onAccent : Colors.accent}
              name={iconName}
            />
          )}
        </>
      )}
    </Pressable>
  )
}

const baseStyles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: scale(12),
  },
  buttonBlock: {
    alignSelf: 'stretch',
  },
  buttonPressed: {
    opacity: 0.75,
  },
  labelPressed: {
    opacity: 0.75,
  },
})

const stylesByVariant = {
  primary: StyleSheet.create({
    button: {
      backgroundColor: Colors.accent,
    },
    buttonDisabled: {
      backgroundColor: Colors.inkFaint,
    },
    label: {
      color: Colors.onAccent,
      ...Fonts.bold,
    },
    labelDisabled: {
      color: Colors.ink,
    },
  }),
  danger: StyleSheet.create({
    button: {
      backgroundColor: Colors.accentDark,
    },
    buttonDisabled: {
      backgroundColor: Colors.inkFaint,
    },
    label: {
      color: Colors.onAccent,
      ...Fonts.bold,
    },
    labelDisabled: {
      color: Colors.ink,
    },
  }),
  secondary: StyleSheet.create({
    button: {
      borderColor: Colors.accent,
      borderWidth: 1.5,
    },
    buttonDisabled: {
      borderColor: Colors.inkFaint,
    },
    label: {
      color: Colors.accentDark,
      ...Fonts.main,
    },
    labelDisabled: {
      color: Colors.inkSoft,
    },
  }),
}

const stylesBySize = {
  medium: StyleSheet.create({
    button: {
      borderRadius: Radius.lg,
      paddingHorizontal: scale(20),
      // 高度统一到 44dp 上下的可点区域，之前 35dp 偏小
      paddingVertical: scale(11),
    },
    label: {
      fontSize: Sizes.small,
    },
  }),
  large: StyleSheet.create({
    button: {
      borderRadius: Radius.lg,
      paddingHorizontal: scale(28),
      paddingVertical: scale(14),
    },
    label: {
      fontSize: Sizes.base,
    },
  }),
}

export default Button
