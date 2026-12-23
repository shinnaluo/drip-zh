import React from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'

import { AppModal } from '../modal/app-modal'
import { AppText } from '../common/app-text'

import cycleModule from '../../lib/cycle'
import { dayCountText } from '../helpers/stats'
import { Colors, Sizes, Spacing, Typography } from '../../styles'
import { humanizeDate } from '../helpers/format-date'

const Item = ({ data }) => {
  const { t } = useTranslation()

  if (!data) return false

  const { date, cycleLength, bleedingLength, isCurrent } = data

  return (
    <View style={styles.row}>
      <View style={styles.accentCell}>
        <AppText>{humanizeDate(date)}</AppText>
        {isCurrent && (
          <AppText style={styles.badge}>
            {t('stats.details.currentCycle')}
          </AppText>
        )}
      </View>
      <View style={styles.cell}>
        <AppText>{dayCountText(cycleLength, t)}</AppText>
      </View>
      <View style={styles.cell}>
        <AppText>{dayCountText(bleedingLength, t)}</AppText>
      </View>
    </View>
  )
}

Item.propTypes = {
  data: PropTypes.object.isRequired,
}

const PeriodDetailsModal = ({ onClose }) => {
  const { t } = useTranslation()
  const renderItem = ({ item }) => <Item data={item} />
  // 第一行是本轮进行中的周期：它的周期天数和经期天数都还没走完。
  // 统计页把这一项排除在「已完成周期」之外，这里也要标出来，
  // 否则同一份数据在两个页面看起来像两个数
  const data = cycleModule()
    .getStats()
    .map((item, index) => ({ ...item, isCurrent: index === 0 }))

  if (!data || data.length === 0) return false

  return (
    <AppModal onClose={onClose} title={t('stats.details.title')}>
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={(item) => item.date}
        ItemSeparatorComponent={ItemDivider}
        ListHeaderComponent={FlatListHeader}
        ListHeaderComponentStyle={styles.headerDivider}
        stickyHeaderIndices={[0]}
        contentContainerStyle={styles.container}
      />
    </AppModal>
  )
}

PeriodDetailsModal.propTypes = {
  onClose: PropTypes.func,
}

const ItemDivider = () => <View style={styles.divider} />

const FlatListHeader = () => {
  const { t } = useTranslation()

  return (
    <View style={styles.row}>
      <View style={styles.accentCell}>
        <AppText style={styles.header}>{t('stats.details.cycleStart')}</AppText>
      </View>
      <View style={styles.cell}>
        <AppText style={styles.header}>
          {t('stats.details.cycleLength')}
        </AppText>
      </View>
      <View style={styles.cell}>
        <AppText style={styles.header}>
          {t('stats.details.bleedingDays')}
        </AppText>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    color: Colors.inkFaint,
    fontSize: Sizes.footnote,
    marginTop: 2,
  },
  divider: {
    height: 1,
    width: '100%',
    backgroundColor: Colors.inkSoft,
  },
  header: {
    ...Typography.accentOrange,
    paddingVertical: Spacing.small,
  },
  headerDivider: {
    borderBottomColor: Colors.ink,
    borderBottomWidth: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.tiny,
    backgroundColor: Colors.surface,
  },
  cell: {
    flex: 2,
    justifyContent: 'center',
  },
  accentCell: {
    flex: 3,
    justifyContent: 'center',
  },
  container: {
    paddingHorizontal: Spacing.base,
  },
})

export default PeriodDetailsModal
