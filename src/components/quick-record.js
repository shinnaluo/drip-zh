import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, TouchableOpacity, View } from 'react-native'

import AppPage from './common/app-page'
import { AppText } from './common/app-text'
import Button from './common/button'

import {
  clearAutoFilledPeriod,
  clearSymptom,
  getCycleDay,
  mapRealmObjToJsObj,
  saveSymptom,
} from '../db'
import {
  periodEndObservable,
  periodLengthObservable,
  savePeriodEnd,
} from '../local-storage'
import { periodEndToRestore, periodFillDates } from '../lib/period-fill'
import { LocalDate } from '@js-joda/core'
import { Colors, Radius, Sizes, Spacing, Typography } from '../styles'
import { isSymptomToggleOn } from './helpers/symptom-toggles'
import { useTranslation } from 'react-i18next'

import { useToday } from '../common/use-today'
import { showDialog } from './common/dialog'

// 快速记录页：一键写进「今天 / 昨天」，不必逐项点开。
// 昨天漏记是最常见的场景，以前只能进日历翻回昨天、再点开盒子。
const QuickRecord = ({ navigate, setDate }) => {
  const { t } = useTranslation()
  const todayDateString = useToday()
  const yesterdayDateString = LocalDate.parse(todayDateString)
    .minusDays(1)
    .toString()
  // 选的是「哪天」这件事本身要跟着日期走：以前存绝对日期，
  // 页面开着跨过零点后「今天」这一格已经指向新的一天，
  // 选中的却还是昨天，一点保存就记错日子
  const [targetKey, setTargetKey] = useState('today')
  const targetDate =
    targetKey === 'today' ? todayDateString : yesterdayDateString
  // 「记录项目」里关掉的项，这一页就不该再给入口：
  // 从前关掉「房事」后这里仍能一键写进库，关掉「体温」后点进来
  // 落到一个没有体温输入框的页面，两条路都是死路
  const isSexEnabled = isSymptomToggleOn('sex')
  const isTemperatureEnabled = isSymptomToggleOn('temperature')

  const dateOptions = [
    {
      key: 'today',
      value: todayDateString,
      label: t('labels.quickRecord.dateToday'),
    },
    {
      key: 'yesterday',
      value: yesterdayDateString,
      label: t('labels.quickRecord.dateYesterday'),
    },
  ]

  // 撤销要回到「写之前」，而不是一律清空：这一天以前可能已经记过
  // （比如已经标了经血量 3），一键记录覆盖后点撤销，原来那条不能一起消失
  const readPrevious = (symptom, date) => {
    const cycleDay = getCycleDay(date)
    return cycleDay && cycleDay[symptom]
      ? mapRealmObjToJsObj(cycleDay[symptom])
      : null
  }

  // 记错了要能撤：确认框里直接给一个「撤销」，写错一次不用去翻日历
  const confirmWithUndo = (message, symptom, previous, periodEndBefore) => {
    showDialog(t('labels.quickRecord.title'), message, [
      {
        // 「撤销」是回滚刚才的误记，不是在毁数据，不该用危险样式；
        // 主操作是「好的」，撤销退成描边次要按钮
        text: t('labels.quickRecord.undo'),
        style: 'secondary',
        onPress: () => {
          // 经期还会自动补后面几天，撤销要把补出来的那些一起撤
          if (symptom === 'bleeding') clearAutoFilledPeriod(targetDate)
          if (previous) saveSymptom(symptom, targetDate, previous)
          else clearSymptom(symptom, targetDate)
          // 上面两步都会顺手清掉「经期结束标记」，撤销要把它还回去，
          // 否则用户先前点过的「经期到这天结束」白白失效
          const restoreEnd = periodEndToRestore({
            before: periodEndBefore,
            after: periodEndObservable.value,
          })
          if (restoreEnd) savePeriodEnd(restoreEnd).catch(() => {})
        },
      },
      { text: t('labels.quickRecord.ok') },
    ])
  }

  // 只有「今天 / 昨天」两个选项，提示里直接用相对说法，比印个日期好读
  const targetLabel =
    targetKey === 'today'
      ? t('labels.quickRecord.dateToday')
      : t('labels.quickRecord.dateYesterday')

  const savePeriodStart = () => {
    // 必须先取旧值再写：写入后同一个 Realm 对象已经被改写
    const previous = readPrevious('bleeding', targetDate)
    // 「新的一次经期开始」会清掉上一次的结束标记，撤销时要还原
    const periodEndBefore = periodEndObservable.value
    saveSymptom('bleeding', targetDate, { exclude: false, value: 2 })
    const filledDays = periodFillDates({
      start: targetDate,
      length: periodLengthObservable.value,
      today: todayDateString,
    }).length
    const doneMessage = t('labels.quickRecord.periodDoneOn', {
      date: targetLabel,
    })
    confirmWithUndo(
      filledDays
        ? `${doneMessage}\n\n${t('labels.quickRecord.periodFilled', {
            days: filledDays,
          })}`
        : doneMessage,
      'bleeding',
      previous,
      periodEndBefore
    )
  }

  const saveSex = () => {
    // 只记「有房事」这一事实：不替用户勾「无避孕措施」，
    // 那是个会被后续分析当真的选择
    const previous = readPrevious('sex', targetDate)
    saveSymptom('sex', targetDate, { partner: true })
    confirmWithUndo(
      t('labels.quickRecord.sexDoneOn', { date: targetLabel }),
      'sex',
      previous
    )
  }

  // 体温只能现在量，所以这个入口永远指向今天
  const openTemperature = () => {
    setDate(todayDateString)
    navigate('CycleDay')
  }
  // 选中「昨天」时按钮不能还写「记录体温」：点下去却打开今天，
  // 用户会以为记到了昨天
  const temperatureLabel =
    targetKey === 'today'
      ? t('labels.quickRecord.temp')
      : t('labels.quickRecord.tempToday')

  return (
    <AppPage title={t('labels.quickRecord.title')}>
      <View style={styles.container}>
        <AppText style={styles.hint}>{t('labels.quickRecord.hint')}</AppText>
        <View style={styles.dates}>
          {dateOptions.map((option) => {
            const isActive = option.key === targetKey

            return (
              <TouchableOpacity
                key={option.key}
                accessibilityRole="radio"
                accessibilityState={{ selected: isActive }}
                onPress={() => setTargetKey(option.key)}
                style={[styles.dateChip, isActive && styles.dateChipActive]}
              >
                <AppText
                  style={[
                    styles.dateChipText,
                    isActive && styles.dateChipTextActive,
                  ]}
                >
                  {option.label}
                </AppText>
              </TouchableOpacity>
            )
          })}
        </View>
        <Button block onPress={savePeriodStart} size="large">
          {t('labels.quickRecord.period')}
        </Button>
        {isSexEnabled && (
          <>
            <View style={styles.spacer} />
            <Button block onPress={saveSex} size="large" variant="secondary">
              {t('labels.quickRecord.sex')}
            </Button>
          </>
        )}
        {isTemperatureEnabled && (
          <>
            <View style={styles.spacer} />
            <Button
              block
              onPress={openTemperature}
              size="large"
              variant="secondary"
            >
              {temperatureLabel}
            </Button>
          </>
        )}
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.link}
          onPress={() => {
            setDate(targetDate)
            navigate('CycleDay')
          }}
        >
          <AppText style={styles.linkText}>
            {t('labels.quickRecord.openDetail')}
          </AppText>
        </TouchableOpacity>
      </View>
    </AppPage>
  )
}

QuickRecord.propTypes = {
  navigate: PropTypes.func,
  setDate: PropTypes.func,
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.base,
  },
  dateChip: {
    backgroundColor: Colors.accentWash,
    borderRadius: Radius.pill,
    marginRight: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  dateChipActive: {
    backgroundColor: Colors.accent,
  },
  dateChipText: {
    color: Colors.inkSoft,
    fontSize: Sizes.small + 1,
  },
  dateChipTextActive: {
    // 之前借 Colors.background 当反白色，深色下它又变成深底色的同一个值，
    // 语义反了；统一用 accent 上的前景色令牌
    color: Colors.onAccent,
    fontWeight: '700',
  },
  dates: {
    flexDirection: 'row',
    marginBottom: Spacing.base,
  },
  hint: {
    ...Typography.hint,
    marginBottom: Spacing.base,
  },
  spacer: {
    height: Spacing.base,
  },
  link: {
    marginTop: Spacing.large,
    paddingVertical: Spacing.tiny,
  },
  linkText: {
    // Colors.purple 实际映射到 app_ink（深色主题下会更暗），
    // 「打开这天的全部记录」在这里是操作入口，其它页面的可点文字
    // （提醒时间、末次月经日期）都用 accent，保持一套
    color: Colors.accentDark,
    fontSize: Sizes.small + 1,
  },
})

export default QuickRecord
