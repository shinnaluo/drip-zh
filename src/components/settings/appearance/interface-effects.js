import React, { useState } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppSwitch from '../../common/app-switch'
import { AppText } from '../../common/app-text'
import SelectTabGroup from '../../cycle-day/select-tab-group'
import { Segment } from '../../common/segment'

import {
  BOTTOM_BAR_STYLES,
  PAGE_SWITCH_GESTURES,
  UI_SCALE_MAX,
  UI_SCALE_MIN,
  UI_SCALE_STEP,
  blurSurfaceObservable,
  bottomBarStyleObservable,
  pageSwitchGestureObservable,
  saveBlurSurface,
  saveBottomBarStyle,
  savePageSwitchGesture,
  saveSwipeBack,
  saveUiScale,
  swipeBackObservable,
  toUiScale,
  uiScaleObservable,
} from '../../../local-storage'
import { Colors, Radius, Sizes, Spacing, Typography } from '../../../styles'

// 「界面与效果 / 导航」两组：模糊、界面缩放、页面切换手势、横移返回、悬浮底栏样式
export const InterfaceEffects = () => {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.appearance.interface',
  })

  const [blur, setBlur] = useState(!!blurSurfaceObservable.value)
  const [scale, setScale] = useState(toUiScale(uiScaleObservable.value))
  const [gesture, setGesture] = useState(pageSwitchGestureObservable.value)
  const [swipeBack, setSwipeBack] = useState(!!swipeBackObservable.value)
  const [barStyle, setBarStyle] = useState(bottomBarStyleObservable.value)

  const onToggleBlur = (value) => {
    setBlur(value)
    saveBlurSurface(value)
  }

  const onToggleSwipeBack = (value) => {
    setSwipeBack(value)
    saveSwipeBack(value)
  }

  // 5% 一档，到头就禁用按钮，不做循环
  const stepScale = (delta) => {
    const next = toUiScale(Math.round((scale + delta) * 100) / 100)
    if (next === scale) return
    setScale(next)
    saveUiScale(next)
  }

  const canDecrease = scale > UI_SCALE_MIN + 0.001
  const canIncrease = scale < UI_SCALE_MAX - 0.001

  const gestureButtons = PAGE_SWITCH_GESTURES.map((mode) => ({
    label: t(`gesture.${mode}`),
    value: mode,
  }))

  const barStyleButtons = BOTTOM_BAR_STYLES.map((style) => ({
    label: t(`barStyle.${style}`),
    value: style,
  }))

  return (
    <View>
      <Segment title={t('effectsTitle')}>
        <AppSwitch
          onToggle={onToggleBlur}
          text={t(blur ? 'blur.on' : 'blur.off')}
          value={blur}
        />
        <AppText style={styles.hint}>{t('blur.text')}</AppText>

        <View style={styles.scaleRow}>
          <View style={styles.scaleText}>
            <AppText>{t('uiScale.text')}</AppText>
            <AppText style={styles.hint}>{t('uiScale.hint')}</AppText>
          </View>
          <View style={styles.stepper}>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={!canDecrease}
              onPress={() => stepScale(-UI_SCALE_STEP)}
              style={[styles.stepButton, !canDecrease && styles.stepDisabled]}
              testID="uiScaleDecrease"
            >
              <AppText style={styles.stepGlyph}>−</AppText>
            </TouchableOpacity>
            <AppText style={styles.stepValue} testID="uiScaleValue">
              {Math.round(scale * 100)}%
            </AppText>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={!canIncrease}
              onPress={() => stepScale(UI_SCALE_STEP)}
              style={[styles.stepButton, !canIncrease && styles.stepDisabled]}
              testID="uiScaleIncrease"
            >
              <AppText style={styles.stepGlyph}>+</AppText>
            </TouchableOpacity>
          </View>
        </View>

        <AppText style={styles.hint}>{t('barStyle.text')}</AppText>
        <SelectTabGroup
          activeButton={barStyle}
          buttons={barStyleButtons}
          onSelect={(next) => {
            if (next === barStyle) return
            setBarStyle(next)
            saveBottomBarStyle(next)
          }}
        />
      </Segment>

      <Segment title={t('navigationTitle')}>
        <AppText style={styles.hint}>{t('gesture.text')}</AppText>
        <SelectTabGroup
          activeButton={gesture}
          buttons={gestureButtons}
          onSelect={(next) => {
            if (next === gesture) return
            setGesture(next)
            savePageSwitchGesture(next)
          }}
        />
        <AppSwitch
          onToggle={onToggleSwipeBack}
          text={t(swipeBack ? 'swipeBack.on' : 'swipeBack.off')}
          value={swipeBack}
        />
        <AppText style={styles.hint}>{t('swipeBack.text')}</AppText>
      </Segment>
    </View>
  )
}

const styles = StyleSheet.create({
  hint: {
    ...Typography.hint,
    color: Colors.inkFaint,
    marginTop: Spacing.tiny,
  },
  scaleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.small,
  },
  scaleText: { flex: 1, paddingRight: Spacing.small },
  stepButton: {
    alignItems: 'center',
    backgroundColor: Colors.accentWash,
    borderRadius: Radius.lg,
    height: Sizes.base + Spacing.base,
    justifyContent: 'center',
    width: Sizes.base + Spacing.base,
  },
  stepDisabled: { opacity: 0.4 },
  stepGlyph: {
    ...Typography.title,
    color: Colors.accent,
    lineHeight: Sizes.base + Spacing.small,
  },
  stepValue: {
    marginHorizontal: Spacing.tiny,
    minWidth: Sizes.base * 2,
    textAlign: 'center',
  },
  stepper: {
    alignItems: 'center',
    flexDirection: 'row',
  },
})

export default InterfaceEffects
