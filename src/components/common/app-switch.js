import React from 'react'
import { Platform, StyleSheet, Switch, View } from 'react-native'
import PropTypes from 'prop-types'

import { AppText } from './app-text'

import { Colors, Containers, Spacing } from '../../styles'

const AppSwitch = ({ onToggle, text, value, disabled }) => {
  // 开关是「操作」，不是数据：轨道色跟其它选中态一样用 accent。
  // 以前用青绿（图表数据序列的色），整个 App 只有这一处非粉的主色
  const trackColor = { true: Colors.accent }
  return (
    <View style={styles.container}>
      <View style={styles.textContainer}>
        <AppText>{text}</AppText>
      </View>
      <Switch
        accessibilityLabel={text}
        accessibilityRole="switch"
        accessibilityState={{ checked: !!value, disabled: !!disabled }}
        onValueChange={onToggle}
        style={styles.switch}
        value={value}
        trackColor={trackColor}
        disabled={disabled}
      />
    </View>
  )
}

AppSwitch.propTypes = {
  onToggle: PropTypes.func.isRequired,
  text: PropTypes.string,
  value: PropTypes.bool,
  disabled: PropTypes.bool,
}

const styles = StyleSheet.create({
  container: {
    ...Containers.rowContainer,
    marginTop: Spacing.tiny,
  },
  switch: {
    flex: 1,
    transform:
      Platform.OS === 'ios'
        ? [{ scaleX: 0.8 }, { scaleY: 0.8 }]
        : [{ scaleX: 1 }, { scaleY: 1 }],
  },
  textContainer: {
    flex: 4,
  },
})

export default AppSwitch
