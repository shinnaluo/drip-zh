import React from 'react'
import { StyleSheet, View } from 'react-native'
import { SystemBars } from 'react-native-edge-to-edge'

import { Colors } from '../../styles'

// 状态栏和手势条一起跟随深浅色，放外面避免每次渲染新建对象
const barStyles = { statusBar: 'auto', navigationBar: 'auto' }

const AppStatusBar = () => (
  <View style={styles.statusBar}>
    {/* 状态栏和底部手势条一起跟随深浅色：导航条是透明的，
        图标颜色不跟着主题走的话，深色下「小白条」会糊进背景里 */}
    <SystemBars style={barStyles} />
  </View>
)

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  statusBar: {
    backgroundColor: Colors.background,
  },
})

export default AppStatusBar
