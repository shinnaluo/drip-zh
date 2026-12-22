import React from 'react'
import PropTypes from 'prop-types'
import { Platform, StyleSheet, View, processColor } from 'react-native'

import BlurSurface from '../native/BlurSurfaceNativeComponent'

// 只有 Android 有原生实现（本项目只出 Android 包）：
// 其它平台直接铺半透明底，保证不白屏、不报错。
const BlurSurfaceView = ({
  style,
  blurRadius,
  cornerRadius,
  fallbackColor,
}) => {
  if (Platform.OS !== 'android') {
    return (
      <View
        pointerEvents="none"
        style={[style, { backgroundColor: fallbackColor }]}
      />
    )
  }
  return (
    <BlurSurface
      pointerEvents="none"
      style={style}
      blurRadius={blurRadius}
      cornerRadius={cornerRadius}
      // 原生侧收的是 Int32 颜色：'transparent' 让底下的本体底色透出来
      fallbackColor={processColor(fallbackColor) || 0}
      // 顶栏/底栏都是静态表面，快照 300ms 一次够用，省电
      captureInterval={320}
    />
  )
}

BlurSurfaceView.propTypes = {
  blurRadius: PropTypes.number,
  cornerRadius: PropTypes.number,
  fallbackColor: PropTypes.string,
  style: PropTypes.oneOfType([
    PropTypes.number,
    PropTypes.object,
    PropTypes.array,
  ]),
}

BlurSurfaceView.defaultProps = {
  blurRadius: 18,
  cornerRadius: 0,
  fallbackColor: 'transparent',
  style: StyleSheet.absoluteFill,
}

export default BlurSurfaceView
