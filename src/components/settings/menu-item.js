import React from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, TouchableOpacity, View } from 'react-native'

import AppIcon from '../common/app-icon'
import { AppText } from '../common/app-text'
import { Segment } from '../common/segment'

import { Colors, Containers, Sizes } from '../../styles'
import { useTranslation } from 'react-i18next'

const MenuItem = ({ item, last, navigate }) => {
  const { t } = useTranslation(null, {
    keyPrefix: 'sideMenu.settings.menuItem',
  })
  return (
    <Segment last={last}>
      <TouchableOpacity
        accessibilityLabel={t(`${item.label}.name`)}
        accessibilityRole="button"
        style={styles.container}
        key={item.label}
        onPress={() => navigate(item.componentName)}
      >
        <View style={styles.textContainer}>
          <AppText style={styles.title}>{t(`${item.label}.name`)}</AppText>
          {!!item.label && <AppText>{t(`${item.label}.text`)}</AppText>}
        </View>
        <AppIcon
          style={styles.chevronContainer}
          name="chevron-right"
          color={Colors.accent}
        />
      </TouchableOpacity>
    </Segment>
  )
}

MenuItem.propTypes = {
  item: PropTypes.object.isRequired,
  last: PropTypes.bool.isRequired,
  navigate: PropTypes.func.isRequired,
}

const styles = StyleSheet.create({
  container: {
    ...Containers.rowContainer,
  },
  title: {
    color: Colors.ink,
    fontSize: Sizes.base + 2,
  },
  textContainer: {
    flex: 5,
  },
  chevronContainer: {
    textAlign: 'right',
    flex: 1,
  },
})

export default MenuItem
