import React, { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppPage from './common/app-page'
import AppTextInput from './common/app-text-input'
import { AppText } from './common/app-text'

import { getCycleDaysSortedByDate, getDbVersion } from '../db'
import { humanizeDate } from './helpers/format-date'

import { Colors, Sizes, Spacing } from '../styles'
import { HIT_SLOP } from '../config'

const MAX_RESULTS = 50

const NoteSearch = ({ navigate, setDate }) => {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.data.noteSearch',
  })
  const [query, setQuery] = useState('')
  // 列表一次只渲染 MAX_RESULTS 条，但以前没有「看剩下的」入口，
  // 摘要写着「共 120 条，显示前 50 条」却没法翻
  const [limit, setLimit] = useState(MAX_RESULTS)
  const dbVersion = getDbVersion()

  const onChangeQuery = (text) => {
    setQuery(text)
    setLimit(MAX_RESULTS)
  }

  // 清空输入走的是另一个入口，之前只清了关键字、没复位条数：
  // 点过几次「显示更多」再清空，列表会比默认一次多出一大截
  const clearQuery = () => onChangeQuery('')

  // 只在库版本变化时全表扫一遍，输入时只做内存过滤
  const allNotes = useMemo(() => {
    return getCycleDaysSortedByDate()
      .filter((day) => day.note && day.note.value)
      .map((day) => ({ date: day.date, note: day.note.value }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbVersion])

  const trimmed = query.trim().toLowerCase()
  const results = trimmed
    ? allNotes.filter((item) => item.note.toLowerCase().includes(trimmed))
    : allNotes

  const openDay = (date) => {
    setDate(date)
    navigate('CycleDay')
  }

  return (
    <AppPage title={t('title')}>
      {/* 以前这些内容直接挂在 AppPage 下面，而 AppPage 本身没有内边距：
          搜索框和每一行备注都顶着屏幕左右边，其它页面统一内缩 16 */}
      <View style={styles.body} testID="noteSearchBody">
        <View style={styles.inputRow}>
          <AppTextInput
            accessibilityLabel={t('placeholder')}
            autoFocus
            onChangeText={onChangeQuery}
            placeholder={t('placeholder')}
            returnKeyType="search"
            style={styles.input}
            value={query}
          />
          {query.length > 0 && (
            <TouchableOpacity
              accessibilityLabel={t('clear')}
              accessibilityRole="button"
              hitSlop={HIT_SLOP}
              onPress={clearQuery}
              style={styles.clearButton}
            >
              <AppText style={styles.clearText}>{t('clear')}</AppText>
            </TouchableOpacity>
          )}
        </View>
        {results.length === 0 ? (
          <AppText style={styles.empty}>
            {trimmed ? t('noMatch') : t('noNotes')}
          </AppText>
        ) : (
          <>
            <AppText style={styles.summary}>
              {t('summary', {
                count: results.length,
                shown: Math.min(results.length, limit),
              })}
            </AppText>
            {results.slice(0, limit).map((item) => (
              <TouchableOpacity
                accessibilityRole="button"
                key={item.date}
                onPress={() => openDay(item.date)}
                style={styles.row}
              >
                <View style={styles.rowTextBlock}>
                  <AppText style={styles.date}>
                    {humanizeDate(item.date)}
                  </AppText>
                  <AppText style={styles.note}>{item.note}</AppText>
                </View>
                <AppText style={styles.chevron}>›</AppText>
              </TouchableOpacity>
            ))}
            {results.length > limit && (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setLimit(limit + MAX_RESULTS)}
                style={styles.moreRow}
              >
                <AppText style={styles.moreText}>
                  {t('more', { count: results.length - limit })}
                </AppText>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>
    </AppPage>
  )
}

NoteSearch.propTypes = {
  navigate: PropTypes.func.isRequired,
  setDate: PropTypes.func.isRequired,
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: Spacing.base,
  },
  chevron: {
    color: Colors.inkFaint,
    // 这里以前用了一个 sizes 里根本不存在的键，箭头一直是 undefined
    // 字号（系统默认 14），比别处小一号
    fontSize: Sizes.subtitle,
    marginLeft: Spacing.small,
  },
  clearButton: {
    paddingHorizontal: Spacing.small,
    paddingVertical: Spacing.tiny,
  },
  clearText: {
    color: Colors.accentDark,
    fontSize: Sizes.small,
  },
  input: {
    flex: 1,
    marginTop: 0,
  },
  moreRow: {
    alignItems: 'center',
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.small,
  },
  moreText: {
    color: Colors.accentDark,
    fontSize: Sizes.small,
  },
  inputRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: Spacing.base,
  },
  date: {
    color: Colors.ink,
    fontSize: Sizes.small + 1,
  },
  empty: {
    color: Colors.inkSoft,
    fontSize: Sizes.small,
    marginTop: Spacing.base,
  },
  note: {
    color: Colors.inkSoft,
    fontSize: Sizes.small,
    marginTop: Spacing.tiny,
  },
  row: {
    alignItems: 'center',
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.small,
  },
  rowTextBlock: {
    flex: 1,
  },
  summary: {
    color: Colors.inkSoft,
    fontSize: Sizes.small,
    marginVertical: Spacing.small,
  },
})

export default NoteSearch
