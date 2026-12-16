import { useColorScheme } from 'react-native'

// react-native-svg 不接受 PlatformColor，所以网格线用两套静态值 + 运行时切换。
// 深色背景上降低不透明度，避免网格比数据更抢眼。
// 3 over 6 覆盖线 / 升温判定线用同一个橙，和 values/app_orange 保持一致
export const CHART_NFP_LINE = '#F0873F'
export const CHART_GRID_LIGHT = 'rgba(140, 132, 155, 0.28)'
export const CHART_GRID_DARK = 'rgba(140, 132, 155, 0.16)'

export const useChartGrid = (): string => {
  const scheme = useColorScheme()

  return scheme === 'dark' ? CHART_GRID_DARK : CHART_GRID_LIGHT
}

export default useChartGrid
