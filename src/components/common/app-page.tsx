import React, { PropsWithChildren } from 'react'
import {
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native'

import { AppText } from './app-text'

import { Colors, Containers, Spacing, Typography } from '../../styles'
import { BOTTOM_BAR_INSET } from './bottom-bar-inset'

type Props = PropsWithChildren<{
  contentContainerStyle?: StyleProp<ViewStyle>
  scrollViewStyle?: StyleProp<ViewStyle>
  title?: string
}>
const AppPage = ({
  children,
  contentContainerStyle,
  scrollViewStyle,
  title,
}: Props) => {
  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollView, contentContainerStyle]}
        // 默认的 'never' 会把「键盘正弹着时的第一下点击」吃掉去收键盘：
        // 备注搜索一进页就 autoFocus，点一条结果要按两下才进得去，
        // 症状/体温页里点「保存」也一样
        keyboardShouldPersistTaps="handled"
        style={scrollViewStyle}
      >
        {Boolean(title) && <AppText style={styles.title}>{title}</AppText>}
        {children}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { ...Containers.pageContainer },
  scrollView: {
    backgroundColor: Colors.background,
    flexGrow: 1,
    // 底栏是浮层，滚到底时最后一行要能露出来
    paddingBottom: BOTTOM_BAR_INSET,
  },
  title: {
    ...Typography.title,
    alignSelf: 'flex-start',
    marginHorizontal: Spacing.base + 2,
  },
})

export default AppPage
