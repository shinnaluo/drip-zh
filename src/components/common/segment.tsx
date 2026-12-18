import React, { PropsWithChildren } from 'react'
import { StyleSheet, View } from 'react-native'

import { AppText } from './app-text'

import { Colors, Containers, Radius, Spacing, Typography } from '../../styles'

type SegmentProps = PropsWithChildren<{
  last?: boolean
  title?: string
  subheader?: string
}>

export const Segment = ({
  children,
  last = false,
  title,
  subheader,
}: SegmentProps) => {
  const containerStyle = last ? styles.containerLast : styles.container

  return (
    <View style={containerStyle}>
      {title && <AppText style={styles.title}>{title}</AppText>}
      {subheader && <AppText style={styles.subheader}>{subheader}</AppText>}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    ...Containers.segmentContainer,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.base - 2,
  },
  containerLast: {
    ...Containers.segmentContainer,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.base - 2,
    // 以前这里和 container 一模一样，last 传了等于没传，
    // 每页末尾都多留一段空白
    marginBottom: 0,
  },
  title: {
    ...Typography.subtitle,
  },
  subheader: {
    ...Typography.subtitle,
    fontWeight: 'bold',
    marginBottom: 0,
  },
})
