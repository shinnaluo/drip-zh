import React from 'react'

import { Path } from 'react-native-svg'

import { CHART_NFP_LINE, useChartGrid } from '../../styles/chart-grid'
import {
  CHART_STROKE_WIDTH,
  CHART_GRID_LINE_HORIZONTAL_WIDTH,
} from '../../config'

interface ChartLineProps {
  path: string
  isNfpLine?: boolean
}

const ChartLine = ({ path, isNfpLine = false }: ChartLineProps) => {
  const chartGrid = useChartGrid()
  const color = isNfpLine ? CHART_NFP_LINE : chartGrid
  const width = isNfpLine
    ? CHART_STROKE_WIDTH
    : CHART_GRID_LINE_HORIZONTAL_WIDTH * 2.5

  return <Path d={path} stroke={color} strokeWidth={width} />
}

export default ChartLine
