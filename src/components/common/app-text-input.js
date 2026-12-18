import React from 'react'
import { StyleSheet, TextInput } from 'react-native'
import PropTypes from 'prop-types'

import { Colors, Radius, Spacing, Typography } from '../../styles'

// autoCapitalize / autoCorrect 以前没兜底：Android 输入法会把首字母自动大写，
// 密码这类字段设的时候是大写、解锁时手打小写就对不上
const AppTextInput = ({
  style,
  autoCapitalize = 'none',
  autoCorrect = false,
  ...props
}) => (
  <TextInput
    autoCapitalize={autoCapitalize}
    autoCorrect={autoCorrect}
    placeholderTextColor={Colors.inkSoft}
    style={[styles.input, style]}
    {...props}
  />
)

AppTextInput.propTypes = {
  autoCapitalize: PropTypes.string,
  autoCorrect: PropTypes.bool,
  style: PropTypes.object,
}

const styles = StyleSheet.create({
  input: {
    backgroundColor: Colors.surface,
    borderColor: Colors.inkSoft,
    borderRadius: Radius.md,
    borderStyle: 'solid',
    borderWidth: 1,
    color: Colors.ink,
    marginTop: Spacing.base,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.small,
    ...Typography.mainText,
  },
})

export default AppTextInput
