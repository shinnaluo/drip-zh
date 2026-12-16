import React from 'react'
import { StyleSheet } from 'react-native'
import PropTypes from 'prop-types'
import { AppText } from '../common/app-text'

import { Spacing } from '../../styles'
import { useTranslation } from 'react-i18next'

function NoTemperature({ trackingOff }) {
  const { t } = useTranslation()
  return (
    <AppText style={styles.warning}>
      {t(
        trackingOff
          ? 'chart.noTemperature.trackingOff'
          : 'chart.noTemperature.description'
      )}
    </AppText>
  )
}

NoTemperature.propTypes = {
  // true = 体温记录整项被关掉，不是「开了但没数据」
  trackingOff: PropTypes.bool,
}

const styles = StyleSheet.create({
  warning: {
    padding: Spacing.large,
  },
})

export default NoTemperature
