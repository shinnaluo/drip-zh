import React, { useEffect, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { AppText } from './app-text'
import Button from './button'
import okButton from './ok-button'

import { Colors, Radius, Spacing, Typography } from '../../styles'

export interface DialogButton {
  text: string
  onPress?: () => void
  // cancel：取消（描边、排在最后、点背景等于点它）
  // destructive：危险动作（深红实心）
  // secondary：描边次要按钮，视觉上让主按钮突出，但它**不是**取消——
  //   点背景不会执行它，所以「撤销」这类会改数据的按钮该用它而不是 cancel
  style?: 'default' | 'cancel' | 'destructive' | 'secondary'
}

export interface DialogOptions {
  title?: string
  message?: string
  buttons?: DialogButton[]
}

// 用来替代 React Native 的 Alert.alert：
// 原生弹窗是系统组件，样式、按钮、配色全都改不动，深色皮肤下就是一块灰底
// 加粉字，和 App 其余部分完全是两套东西。这里自己画一个，颜色、圆角、
// 字号、按钮宽度都跟卡片一致。
let stack: DialogOptions[] = []
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((listener) => listener())

function normalize(options: DialogOptions): DialogOptions {
  const buttons: DialogButton[] = options.buttons?.length
    ? options.buttons
    : (okButton() as DialogButton[])
  // 取消永远排在最后：调用处有的是 [确认, 取消]，有的是 [取消, 确认]，
  // 不归一化的话同一套对话框在不同页面按钮位置相反
  const ordered = [
    ...buttons.filter((button) => button.style !== 'cancel'),
    ...buttons.filter((button) => button.style === 'cancel'),
  ]
  return { ...options, buttons: ordered }
}

// 和 Alert.alert 同签名，方便逐处替换
export function showDialog(
  titleOrOptions: string | DialogOptions,
  message?: string,
  buttons?: DialogButton[]
) {
  const options =
    typeof titleOrOptions === 'string'
      ? { title: titleOrOptions, message, buttons }
      : titleOrOptions
  stack = [...stack, normalize(options)]
  emit()
}

export function dismissDialog() {
  stack = stack.slice(1)
  emit()
}

// 测试用：拿到当前还在排队的弹窗（含按钮，便于直接点）
export function getDialogs(): DialogOptions[] {
  return [...stack]
}

export function resetDialogs() {
  stack = []
  emit()
}

export function DialogHost() {
  const [items, setItems] = useState<DialogOptions[]>(stack)

  useEffect(() => {
    const listener = () => setItems([...stack])
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, [])

  const current = items[0]
  if (!current) return null

  const press = (button: DialogButton) => {
    // 先关掉当前这层再执行：密码确认这类流程会在 onPress 里立刻弹出下一层
    dismissDialog()
    button.onPress?.()
  }

  const pressBackdrop = () => {
    const cancel = current.buttons?.find((button) => button.style === 'cancel')
    if (cancel) press(cancel)
    else dismissDialog()
  }

  const buttons = current.buttons || []
  const isRow = buttons.length === 2
  const cancelFirst = buttons.filter((b) => b.style === 'cancel')
  const actions = buttons.filter((b) => b.style !== 'cancel')

  return (
    <Modal
      animationType="fade"
      onRequestClose={pressBackdrop}
      transparent
      visible
    >
      <Pressable
        accessibilityViewIsModal
        onPress={pressBackdrop}
        style={styles.backdrop}
        testID="dialog-backdrop"
      >
        {/* 点卡片本身不该把弹窗关掉 */}
        <Pressable onPress={() => {}} style={styles.card}>
          {/* 导入失败、Realm 报错这类正文能有十几行，不限制高度会把按钮顶出屏幕 */}
          <ScrollView
            bounces={false}
            contentContainerStyle={styles.bodyContent}
            style={styles.body}
          >
            {current.title ? (
              <AppText style={styles.title}>{current.title}</AppText>
            ) : null}
            {current.message ? (
              <AppText style={styles.message}>{current.message}</AppText>
            ) : null}
          </ScrollView>
          <View style={[styles.buttons, isRow && styles.buttonsRow]}>
            {(isRow ? [...cancelFirst, ...actions] : buttons).map(
              (button, index) => (
                <View
                  key={`${button.text}-${index}`}
                  style={isRow ? styles.buttonSlotRow : styles.buttonSlot}
                  testID={`dialog-button-slot-${index}`}
                >
                  <Button
                    block
                    onPress={() => press(button)}
                    size="large"
                    style={styles.button}
                    variant={
                      button.style === 'cancel' || button.style === 'secondary'
                        ? 'secondary'
                        : button.style === 'destructive'
                        ? 'danger'
                        : 'primary'
                    }
                  >
                    {button.text}
                  </Button>
                </View>
              )
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.large,
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingBottom: Spacing.tiny,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    maxHeight: '80%',
    padding: Spacing.xl,
    width: '100%',
  },
  title: {
    ...Typography.subtitle,
    marginBottom: Spacing.small,
  },
  message: {
    ...Typography.body,
  },
  buttons: {
    gap: Spacing.md,
    marginTop: Spacing.xl,
    // 正文再长也只让上面那段滚动，按钮本身不允许被压扁
    flexShrink: 0,
  },
  buttonsRow: {
    flexDirection: 'row',
  },
  // 只有并排时才需要 flex:1 把两枚按钮拉成等宽。
  // 纵向排列时加 flex:1 会变成 flexBasis 0，槽位被压成零高，
  // 按钮只剩半截露在卡片外（v2.0.13「已保存到本机」就是这样）
  buttonSlot: {},
  buttonSlotRow: {
    flex: 1,
  },
  button: {
    marginTop: 0,
  },
})
