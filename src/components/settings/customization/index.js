import React, { useEffect, useState } from 'react'
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native'
import DateTimePicker from 'react-native-modal-datetime-picker'
import { useTranslation } from 'react-i18next'
import AppPage from '../../common/app-page'
import AppSwitch from '../../common/app-switch'
import { AppText } from '../../common/app-text'
import TemperatureSlider from './temperature-slider'
import { Segment } from '../../common/segment'
import TrackingCategorySwitch from '../../common/tracking-category-switch'
import SelectTabGroup from '../../cycle-day/select-tab-group'

import {
  cervixTrackingCategoryObservable,
  desireTrackingCategoryObservable,
  fertilityTrackingObservable,
  moodTrackingCategoryObservable,
  mucusTrackingCategoryObservable,
  noteTrackingCategoryObservable,
  lhTrackingCategoryObservable,
  disturbanceTrackingCategoryObservable,
  pregnancyObservable,
  savePregnancy,
  saveTrackingMode,
  trackingModeObservable,
  painTrackingCategoryObservable,
  saveFertilityTrackingEnabled,
  saveTrackingCategory,
  saveUseCervixAsSecondarySymptom,
  sexTrackingCategoryObservable,
  temperatureTrackingCategoryObservable,
  useCervixAsSecondarySymptomObservable,
} from '../../../local-storage'
import { SYMPTOMS } from '../../../config'
import cycleModule from '../../../lib/cycle'
import { LocalDate } from '@js-joda/core'
import {
  isGuessedLmp,
  parseLmpDate,
  resolveLmpOnEnable,
} from '../../helpers/home'
import { InfertileDaysInfo } from './sections/infertile-days-info'
import { PeriodPrediction } from './sections/period-prediction'
import { CustomizationCalendar } from './sections/customization-calendar'
import { Colors, Sizes, Spacing } from '../../../styles'
import { showDialog } from '../../common/dialog'

const Settings = () => {
  const { t } = useTranslation()

  const [useCervixAsSecondarySymptom, setUseCervixAsSecondarySymptom] =
    useState(useCervixAsSecondarySymptomObservable.value)

  const [isTemperatureTrackingCategoryEnabled, setTemperatureTrackingCategory] =
    useState(temperatureTrackingCategoryObservable.value)

  const [isMucusTrackingCategoryEnabled, setMucusTrackingCategory] = useState(
    mucusTrackingCategoryObservable.value
  )

  const [isCervixTrackingCategoryEnabled, setCervixTrackingCategory] = useState(
    cervixTrackingCategoryObservable.value
  )

  const [isSexTrackingCategoryEnabled, setSexTrackingCategory] = useState(
    sexTrackingCategoryObservable.value
  )

  const [isDesireTrackingCategoryEnabled, setDesireTrackingCategory] = useState(
    desireTrackingCategoryObservable.value
  )

  const [isPainTrackingCategoryEnabled, setPainTrackingCategory] = useState(
    painTrackingCategoryObservable.value
  )

  const [isMoodTrackingCategoryEnabled, setMoodTrackingCategory] = useState(
    moodTrackingCategoryObservable.value
  )

  const [isNoteTrackingCategoryEnabled, setNoteTrackingCategory] = useState(
    noteTrackingCategoryObservable.value
  )

  const [isLhTrackingCategoryEnabled, setLhTrackingCategory] = useState(
    lhTrackingCategoryObservable.value
  )

  const [isDisturbanceTrackingCategoryEnabled, setDisturbanceTrackingCategory] =
    useState(disturbanceTrackingCategoryObservable.value)

  const [trackingMode, setTrackingMode] = useState(trackingModeObservable.value)

  const [isPregnant, setIsPregnant] = useState(
    pregnancyObservable.value ? pregnancyObservable.value.enabled : false
  )
  // 末次月经可以改：只按「今天减周期天数」自动推，月经推迟才发现怀孕的人
  // 孕周会一直差一大截
  const [lmp, setLmp] = useState(pregnancyObservable.value?.lmp ?? null)
  const [isLmpPickerVisible, setIsLmpPickerVisible] = useState(false)
  // 「界面上这个末次月经是推算出来的吗」现算，不存 state：
  // 以前存布尔值，用户手选了真实日期后那行「这是推算的」还挂着；
  // 离开页面再回来又自己消失，同一份数据两种说法
  // 日期可能是导入设置带进来的坏值：那种一律按「还没填」显示，
  // 否则这一行会印出一串无效日期，日期选择器还会拿到 Invalid Date
  const lmpIsValid = !!parseLmpDate(lmp)
  const lmpIsGuessed =
    lmpIsValid &&
    isGuessedLmp(
      lmp,
      LocalDate.now().toEpochDay(),
      cycleModule().getCycleDayNumber(LocalDate.now().toString())
    )

  const [isFertilityTrackingEnabled, setFertilityTrackingEnabled] = useState(
    fertilityTrackingObservable.value
  )

  // 十个症状开关默认折叠：整页原本二十来个 Segment，找一个开关要滑很久
  const [isSymptomsOpen, setIsSymptomsOpen] = useState(false)

  const fertilityTrackingToggle = (value) => {
    setFertilityTrackingEnabled(value)
    saveFertilityTrackingEnabled(value)
  }

  const temperatureTrackingCategoryToggle = (value) => {
    setTemperatureTrackingCategory(value)
    saveTrackingCategory('temperature', value)
    if (!value) {
      setFertilityTrackingEnabled(false)
      saveFertilityTrackingEnabled(false)
    }
  }
  const mucusTrackingCategoryToggle = (value) => {
    manageSecondarySymptom(cervixTrackingCategoryObservable.value, value)
  }
  const cervixTrackingCategoryToggle = (value) => {
    manageSecondarySymptom(value, mucusTrackingCategoryObservable.value)
  }
  const sexTrackingCategoryToggle = (value) => {
    setSexTrackingCategory(value)
    saveTrackingCategory('sex', value)
  }
  const desireTrackingCategoryToggle = (value) => {
    setDesireTrackingCategory(value)
    saveTrackingCategory('desire', value)
  }
  const painTrackingCategoryToggle = (value) => {
    setPainTrackingCategory(value)
    saveTrackingCategory('pain', value)
  }
  const moodTrackingCategoryToggle = (value) => {
    setMoodTrackingCategory(value)
    saveTrackingCategory('mood', value)
  }
  const noteTrackingCategoryToggle = (value) => {
    setNoteTrackingCategory(value)
    saveTrackingCategory('note', value)
  }

  const lhTrackingCategoryToggle = (value) => {
    setLhTrackingCategory(value)
    saveTrackingCategory('lh', value)
  }

  const disturbanceTrackingCategoryToggle = (value) => {
    setDisturbanceTrackingCategory(value)
    saveTrackingCategory('disturbance', value)
  }

  // 开关配置表，替代十段重复的 JSX
  const symptomSwitches = [
    {
      symptom: SYMPTOMS[1],
      toggle: temperatureTrackingCategoryToggle,
      value: isTemperatureTrackingCategoryEnabled,
    },
    {
      symptom: SYMPTOMS[2],
      toggle: (enabled) => mucusTrackingCategoryToggle(enabled),
      value: isMucusTrackingCategoryEnabled,
    },
    {
      symptom: SYMPTOMS[3],
      toggle: (enabled) => cervixTrackingCategoryToggle(enabled),
      value: isCervixTrackingCategoryEnabled,
    },
    {
      symptom: SYMPTOMS[4],
      toggle: sexTrackingCategoryToggle,
      value: isSexTrackingCategoryEnabled,
    },
    {
      symptom: SYMPTOMS[5],
      toggle: desireTrackingCategoryToggle,
      value: isDesireTrackingCategoryEnabled,
    },
    {
      symptom: SYMPTOMS[6],
      toggle: painTrackingCategoryToggle,
      value: isPainTrackingCategoryEnabled,
    },
    {
      symptom: SYMPTOMS[7],
      toggle: moodTrackingCategoryToggle,
      value: isMoodTrackingCategoryEnabled,
    },
    {
      symptom: SYMPTOMS[8],
      toggle: noteTrackingCategoryToggle,
      value: isNoteTrackingCategoryEnabled,
    },
    {
      symptom: SYMPTOMS[9],
      toggle: lhTrackingCategoryToggle,
      value: isLhTrackingCategoryEnabled,
    },
    {
      symptom: SYMPTOMS[10],
      toggle: disturbanceTrackingCategoryToggle,
      value: isDisturbanceTrackingCategoryEnabled,
      isLast: true,
    },
  ]
  const enabledSymptomCount = symptomSwitches.filter(
    (item) => item.value
  ).length

  const trackingModeButtons = [
    { label: t('sideMenu.settings.mode.track'), value: 0 },
    { label: t('sideMenu.settings.mode.conceive'), value: 1 },
    { label: t('sideMenu.settings.mode.avoid'), value: 2 },
  ]
  const trackingModeIndex =
    { track: 0, conceive: 1, avoid: 2 }[trackingMode] || 0
  const trackingModeValues = ['track', 'conceive', 'avoid']

  const onSelectTrackingMode = (value) => {
    const mode = trackingModeValues[value]
    setTrackingMode(mode)
    saveTrackingMode(mode)
  }

  // 开启怀孕模式时，用当前周期第一天作为末次月经（末次月经 + 280 天 = 预产期）
  const pregnancyToggle = (value) => {
    setIsPregnant(value)
    if (!value) {
      savePregnancy({ enabled: false, lmp: lmp ?? null })
      return
    }
    // 上次手填过、还在孕期窗口内就沿用，别按周期天数重算把日期顶掉
    const resolvedLmp = resolveLmpOnEnable({
      storedLmp: lmp,
      todayEpochDay: LocalDate.now().toEpochDay(),
      cycleDayNumber: cycleModule().getCycleDayNumber(
        LocalDate.now().toString()
      ),
    })
    setLmp(resolvedLmp)
    savePregnancy({ enabled: true, lmp: resolvedLmp })
  }

  const onPickLmp = (date) => {
    setIsLmpPickerVisible(false)
    // 只取日期部分，避免时区把日子挪一天
    const picked = LocalDate.of(
      date.getFullYear(),
      date.getMonth() + 1,
      date.getDate()
    ).toString()
    setLmp(picked)
    setIsPregnant(true)
    savePregnancy({ enabled: true, lmp: picked })
  }

  const fertilityTrackingText = t(
    `sideMenu.settings.customization.fertilityPhases.${
      isFertilityTrackingEnabled ? 'on' : 'off'
    }`
  )

  const secondarySymptomButtons = [
    {
      label: t('symptoms.mucus'),
      value: 0,
    },
    {
      label: t('symptoms.cervix'),
      value: 1,
    },
  ]

  const onSelectTab = (value) => {
    if (isMucusTrackingCategoryEnabled && isCervixTrackingCategoryEnabled) {
      setUseCervixAsSecondarySymptom(value)
      saveUseCervixAsSecondarySymptom(value)
    } else {
      secondarySymptomDisabledPrompt()
    }
  }

  // 进页面只需把「谁是次要症状」对齐到存储，绝不能写回存储：
  // 旧写法无条件调 saveTrackingCategory，两个开关都关着时还会顺手
  // 把生育跟踪关掉，用户什么都没动设置却被改。
  // 同时把 effect 移到 manageSecondarySymptom 定义之后（原来是先引用后定义）。
  useEffect(() => {
    const cervix = cervixTrackingCategoryObservable.value
    const mucus = mucusTrackingCategoryObservable.value
    if (cervix && mucus) return
    setUseCervixAsSecondarySymptom(cervix ? 1 : 0)
  }, [])

  const manageSecondarySymptom = (cervix, mucus) => {
    if (!cervix && mucus) {
      setUseCervixAsSecondarySymptom(0)
      saveUseCervixAsSecondarySymptom(0)
    } else if (cervix && !mucus) {
      setUseCervixAsSecondarySymptom(1)
      saveUseCervixAsSecondarySymptom(1)
    } else if (!cervix && !mucus) {
      setFertilityTrackingEnabled(false)
      saveFertilityTrackingEnabled(false)
    }
    setMucusTrackingCategory(mucus)
    saveTrackingCategory('mucus', mucus)
    setCervixTrackingCategory(cervix)
    saveTrackingCategory('cervix', cervix)
  }

  const secondarySymptomDisabledPrompt = () => {
    if (!isFertilityTrackingEnabled) {
      showDialog(
        t('sideMenu.settings.customization.secondarySymptom.alert.title'),
        t(
          'sideMenu.settings.customization.secondarySymptom.alert.textFertilityTrackingDisabled'
        ),
        [{ text: t('shared.ok') }]
      )
    } else if (
      // 只开了一个也要提示：以前这里要求「两个都没开」才算，
      // 于是开着宫颈黏液、关着宫颈时，点「宫颈」按钮既不改也不提示，
      // 界面看着像点坏了
      !isMucusTrackingCategoryEnabled ||
      !isCervixTrackingCategoryEnabled
    ) {
      showDialog(
        t('sideMenu.settings.customization.secondarySymptom.alert.title'),
        t(
          'sideMenu.settings.customization.secondarySymptom.alert.textMissingSecondarySymptoms'
        ),
        [{ text: t('shared.ok') }]
      )
    }
  }

  const manageFertilityFeature =
    isTemperatureTrackingCategoryEnabled &&
    (isMucusTrackingCategoryEnabled || isCervixTrackingCategoryEnabled)

  const fertilityDisabledPrompt = () => {
    if (!manageFertilityFeature) {
      showDialog(
        t(
          'sideMenu.settings.customization.fertilityPhases.disabledModal.title'
        ),
        t(
          'sideMenu.settings.customization.fertilityPhases.disabledModal.description'
        ),
        [{ text: t('shared.ok') }]
      )
    }
  }

  return (
    <AppPage title={t('sideMenu.settings.customization.title')}>
      {isPregnant ? (
        <Segment title={t('sideMenu.settings.mode.title')}>
          <AppText>{t('sideMenu.settings.mode.pregnantHint')}</AppText>
        </Segment>
      ) : (
        <Segment title={t('sideMenu.settings.mode.title')}>
          <AppText>{t('sideMenu.settings.mode.description')}</AppText>
          <SelectTabGroup
            activeButton={trackingModeIndex}
            buttons={trackingModeButtons}
            onSelect={onSelectTrackingMode}
            variant="secondary"
          />
        </Segment>
      )}

      <Segment title={t('sideMenu.settings.pregnancy.title')}>
        <AppText>{t('sideMenu.settings.pregnancy.description')}</AppText>
        <AppSwitch
          onToggle={pregnancyToggle}
          text={t('sideMenu.settings.pregnancy.enable')}
          value={isPregnant}
        />
        {isPregnant && lmpIsGuessed && lmp && (
          // 打开开关时这个日期是照着最近周期倒推出来的，
          // 以前界面只显示一个日期，看不出是推算值
          <AppText style={styles.lmpNote}>
            {t('sideMenu.settings.pregnancy.lmpGuessed')}
          </AppText>
        )}
        {isPregnant && (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setIsLmpPickerVisible(true)}
            style={styles.lmpRow}
          >
            <AppText style={styles.lmpLabel}>
              {t('sideMenu.settings.pregnancy.lmp')}
            </AppText>
            <AppText style={styles.lmpValue}>
              {lmpIsValid ? lmp : t('sideMenu.settings.pregnancy.lmpHint')}
            </AppText>
          </TouchableOpacity>
        )}
        <DateTimePicker
          isVisible={isLmpPickerVisible}
          mode="date"
          date={lmpIsValid ? new Date(`${lmp}T00:00:00`) : new Date()}
          maximumDate={new Date()}
          onConfirm={onPickLmp}
          onCancel={() => setIsLmpPickerVisible(false)}
          confirmText={t('shared.ok')}
          cancelText={t('shared.cancel')}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
        />
      </Segment>

      <Segment
        title={t('sideMenu.settings.customization.trackingCategories.title')}
      >
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setIsSymptomsOpen(!isSymptomsOpen)}
          style={styles.switchHeader}
        >
          <AppText style={styles.switchSummary}>
            {t('sideMenu.settings.customization.trackingCategories.summary', {
              count: enabledSymptomCount,
              total: symptomSwitches.length,
            })}
          </AppText>
          <AppText style={styles.switchToggle}>
            {isSymptomsOpen
              ? t('sideMenu.settings.customization.trackingCategories.collapse')
              : t('sideMenu.settings.customization.trackingCategories.expand')}
          </AppText>
        </TouchableOpacity>
        {isSymptomsOpen &&
          symptomSwitches.map(({ symptom, toggle, value, isLast }) => (
            <View key={symptom} style={isLast && styles.lastSwitch}>
              <TrackingCategorySwitch
                onToggle={toggle}
                text={t(`symptoms.${symptom}`)}
                value={value}
                symptom={symptom}
              />
            </View>
          ))}
      </Segment>

      {/* 以前整张卡包在 Pressable 里，点标题、点说明都会弹窗，误触面太大 */}
      <Segment
        title={t('sideMenu.settings.customization.fertilityPhases.title')}
      >
        <AppText>
          {t('sideMenu.settings.customization.fertilityPhases.description')}
        </AppText>
        {/* 依赖关系写在卡片里：以前要滚回上面看「记录项目」才知道缺哪项开关 */}
        <AppText style={styles.inlineHintText}>
          {t('sideMenu.settings.customization.fertilityPhases.requirement')}
        </AppText>
        <AppSwitch
          onToggle={fertilityTrackingToggle}
          text={fertilityTrackingText}
          value={isFertilityTrackingEnabled}
          disabled={!manageFertilityFeature}
        />
        {!manageFertilityFeature && (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={fertilityDisabledPrompt}
            style={styles.inlineHint}
          >
            <AppText style={styles.inlineHintText}>
              {t(
                'sideMenu.settings.customization.fertilityPhases.disabledModal.title'
              )}
            </AppText>
          </TouchableOpacity>
        )}
      </Segment>

      <PeriodPrediction />

      {/* 分组标题卡：全页只有这一张把标题写成加粗、还顺手传了 last，
          结果标题比别的卡片粗一档、下方又少一段间距，紧贴着「体温刻度」 */}
      <Segment
        title={t('sideMenu.settings.customization.titleSymptoThermalMethod')}
      />

      <Segment
        title={t('sideMenu.settings.customization.temperatureScale.title')}
      >
        <AppText>
          {t('sideMenu.settings.customization.temperatureScale.description')}
        </AppText>
        <TemperatureSlider disabled={!isTemperatureTrackingCategoryEnabled} />
        {!isTemperatureTrackingCategoryEnabled && (
          <AppText style={styles.inlineHintText}>
            {t(
              'sideMenu.settings.customization.temperatureScale.disabled.title'
            )}
          </AppText>
        )}
      </Segment>

      <Segment
        title={t('sideMenu.settings.customization.secondarySymptom.title')}
      >
        <AppText>
          {t('sideMenu.settings.customization.secondarySymptom.text')}
        </AppText>
        <AppText style={styles.inlineHintText}>
          {t('sideMenu.settings.customization.secondarySymptom.requirement')}
        </AppText>
        <SelectTabGroup
          activeButton={useCervixAsSecondarySymptom}
          buttons={secondarySymptomButtons}
          onSelect={(value) => onSelectTab(value)}
          disabled={!isFertilityTrackingEnabled}
          variant="secondary"
        />
      </Segment>
      <CustomizationCalendar />
      <InfertileDaysInfo />
    </AppPage>
  )
}

const styles = StyleSheet.create({
  inlineHint: {
    marginTop: Spacing.small,
  },
  inlineHintText: {
    color: Colors.inkFaint,
    fontSize: Sizes.footnote,
    marginTop: Spacing.tiny,
  },
  lastSwitch: {
    paddingBottom: Spacing.xxs,
  },
  switchHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  switchSummary: {
    color: Colors.inkSoft,
    fontSize: Sizes.small + 1,
  },
  switchToggle: {
    color: Colors.accentDark,
    fontSize: Sizes.small + 1,
  },
  lmpLabel: {
    color: Colors.inkSoft,
    fontSize: Sizes.small + 1,
  },
  lmpNote: {
    color: Colors.inkFaint,
    fontSize: Sizes.footnote,
    marginTop: Spacing.tiny,
  },
  lmpRow: {
    alignItems: 'center',
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.small,
    paddingVertical: Spacing.small,
  },
  lmpValue: {
    color: Colors.accentDark,
    fontSize: Sizes.small + 1,
  },
})

export default Settings
