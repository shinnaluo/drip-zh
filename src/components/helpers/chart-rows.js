// 图表空态的判定：只有「能画到图上」的东西才算有数据。
// 症状行受「记录项目」开关影响，体温列还要真的有温度数据。
// 单独成文件（不 import local-storage），这样纯函数用例不必把 AsyncStorage 拖进来。
export const hasDrawableChartRows = ({
  symptomRowCount,
  showTemperatureColumn,
}) => symptomRowCount > 0 || showTemperatureColumn
