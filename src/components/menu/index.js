import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'

import MenuItem from './menu-item'

import { Colors, Containers, Radius, Spacing } from '../../styles'
import { pages } from '../pages'

// 当前页可能是一个子页（Reminders / CycleDay / NoteSearch…），
// 这时底栏要把它所属的那个 tab 点亮，否则 5 个图标全是灰的
const resolveTab = (component) => {
  let page = pages.find((item) => item.component === component)
  const visited = new Set()
  while (page && !page.isInMenu && page.parent) {
    if (visited.has(page.component)) break
    visited.add(page.component)
    page = pages.find((item) => item.component === page.parent)
  }
  return page && page.isInMenu ? page.component : null
}

const Menu = ({ currentPage, navigate }) => {
  const menuItems = pages.filter((page) => page.isInMenu)
  const activeTab = resolveTab(currentPage)

  const { t } = useTranslation(null, { keyPrefix: 'bottomMenu' })
  const { bottom } = useSafeAreaInsets()

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(bottom, 12) }]}>
      <View style={styles.bar}>
        {menuItems.map(({ icon, labelKey, component }) => (
          <MenuItem
            isActive={component === activeTab}
            onPress={() => navigate(component)}
            icon={icon}
            key={labelKey}
            label={t(labelKey)}
          />
        ))}
      </View>
    </View>
  )
}

Menu.propTypes = {
  currentPage: PropTypes.string,
  navigate: PropTypes.func,
}

const styles = StyleSheet.create({
  bar: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 8,
    flexDirection: 'row',
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.xs,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
  },
  wrapper: {
    backgroundColor: 'transparent',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.tiny,
    ...Containers.rowContainer,
  },
})

export default Menu
