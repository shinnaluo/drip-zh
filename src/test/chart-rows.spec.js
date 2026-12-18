import { hasDrawableChartRows } from '../components/helpers/chart-rows'

describe('hasDrawableChartRows', () => {
  test('没有任何症状行、也没有体温列时不画图', () => {
    expect(
      hasDrawableChartRows({ symptomRowCount: 0, showTemperatureColumn: false })
    ).toBe(false)
  })

  test('只有症状行时画图', () => {
    expect(
      hasDrawableChartRows({ symptomRowCount: 2, showTemperatureColumn: false })
    ).toBe(true)
  })

  test('只有体温列时画图', () => {
    expect(
      hasDrawableChartRows({ symptomRowCount: 0, showTemperatureColumn: true })
    ).toBe(true)
  })
})
