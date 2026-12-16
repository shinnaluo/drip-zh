import React from 'react'
import PropTypes from 'prop-types'
import { StyleSheet, View } from 'react-native'

import DripIcon from '../../assets/icons/drip-icons'
import { getSymptomIcon } from '../helpers/symptom-icon'

import { Colors, Containers } from '../../styles'
import { CHART_Y_AXIS_WIDTH, CHART_ICON_SIZE } from '../../config'

const SymptomIcon = ({ symptom, height }) => {
  return (
    <View style={styles.container} width={CHART_Y_AXIS_WIDTH} height={height}>
      <DripIcon
        size={CHART_ICON_SIZE}
        name={getSymptomIcon(symptom)}
        color={Colors.accent}
      />
    </View>
  )
}

SymptomIcon.propTypes = {
  height: PropTypes.number,
  symptom: PropTypes.string,
}

const styles = StyleSheet.create({
  container: {
    ...Containers.centerItems,
  },
})

export default SymptomIcon
