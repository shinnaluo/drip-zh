import React from 'react'
import PropTypes from 'prop-types'
import createIconSet from '@react-native-vector-icons/icomoon'
import iconConfig from '../../assets/icons/selection.json'

import { Colors, Sizes } from '../../styles'

const Icon = createIconSet(iconConfig, { fontFileName: 'Menu.ttf' })

const MenuIcon = ({ isActive, name, size = Sizes.menuIcon }) => {
  const color = isActive ? Colors.accent : Colors.inkFaint

  return <Icon name={name} size={size} color={color} />
}

MenuIcon.propTypes = {
  isActive: PropTypes.bool,
  name: PropTypes.string.isRequired,
  size: PropTypes.number,
}

export default MenuIcon
