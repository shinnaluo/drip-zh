import { buildPredictionByDate } from '../components/helpers/calendar'

const today = '2026-12-18'

describe('buildPredictionByDate', () => {
  test('已经过去的窗口一天都不画', () => {
    const windows = [
      {
        dates: ['2026-08-20', '2026-08-21', '2026-08-22'],
        center: '2026-08-21',
      },
      { dates: ['2026-09-24', '2026-09-25'], center: '2026-09-24' },
    ]
    expect(buildPredictionByDate(windows, today)).toEqual({})
  })

  test('未来的窗口照旧：中心日实心、其余虚线', () => {
    const map = buildPredictionByDate(
      [
        {
          dates: ['2026-12-20', '2026-12-21', '2026-12-22'],
          center: '2026-12-21',
        },
      ],
      today
    )
    expect(map).toEqual({
      '2026-12-20': 'dashed',
      '2026-12-21': 'solid',
      '2026-12-22': 'dashed',
    })
  })

  test('窗口跨过今天：中心日已在过去时，最早剩下的那天当实心', () => {
    const map = buildPredictionByDate(
      [
        {
          dates: ['2026-12-16', '2026-12-17', '2026-12-18'],
          center: '2026-12-16',
        },
      ],
      today
    )
    expect(map).toEqual({ '2026-12-18': 'solid' })
  })
})
