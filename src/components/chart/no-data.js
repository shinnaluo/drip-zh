import React from 'react'
import { StyleSheet, View } from 'react-native'
import PropTypes from 'prop-types'

import { AppText } from '../common/app-text'
import Button from '../common/button'

import { Containers } from '../../styles'
import { useTranslation } from 'react-i18next'

// 两种空态：一条记录都没有 vs 有记录但图上没有可画的行
// （只记了干扰因素/排卵试纸，或把体温列关掉了）。文案必须分开，
// 否则用户明明记过东西，却被告诉「你还没有记录任何数据」
const NoData = ({ navigate, variant = 'noData' }) => {
  const { t } = useTranslation()
  return (
    <View style={styles.container}>
      <AppText>
        {variant === 'nothingToPlot'
          ? t('chart.noData.nothingToPlotDescription')
          : t('chart.noData.description')}
      </AppText>
      <Button
        block
        onPress={() => {
          navigate('CycleDay')
        }}
      >
        {t('chart.noData.buttonText')}
      </Button>
    </View>
  )
}

NoData.propTypes = {
  navigate: PropTypes.func.isRequired,
  variant: PropTypes.oneOf(['noData', 'nothingToPlot']),
}

const styles = StyleSheet.create({
  container: {
    ...Containers.centerItems,
  },
})

export default NoData
