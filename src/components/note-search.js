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
  const dbVersion = getDbVersion()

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
      <View style={styles.inputRow}>
        <AppTextInput
          accessibilityLabel={t('placeholder')}
          autoFocus
          onChangeText={setQuery}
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
            onPress={() => setQuery('')}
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
              shown: Math.min(results.length, MAX_RESULTS),
            })}
          </AppText>
          {results.slice(0, MAX_RESULTS).map((item) => (
            <TouchableOpacity
              accessibilityRole="button"
              key={item.date}
              onPress={() => openDay(item.date)}
              style={styles.row}
            >
              <View style={styles.rowTextBlock}>
                <AppText style={styles.date}>{humanizeDate(item.date)}</AppText>
                <AppText style={styles.note}>{item.note}</AppText>
              </View>
              <AppText style={styles.chevron}>›</AppText>
            </TouchableOpacity>
          ))}
        </>
      )}
    </AppPage>
  )
}

NoteSearch.propTypes = {
  navigate: PropTypes.func.isRequired,
  setDate: PropTypes.func.isRequired,
}

const styles = StyleSheet.create({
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
    color: Colors.accent,
    fontSize: Sizes.small,
  },
  input: {
    flex: 1,
    marginTop: 0,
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
    color: Colors.grey,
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
    color: Colors.grey,
    fontSize: Sizes.small,
    marginVertical: Spacing.small,
  },
})

export default NoteSearch
