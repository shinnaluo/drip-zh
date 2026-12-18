import { LocalDate } from '@js-joda/core'
import { guessLmpEpochDay, isGuessedLmp } from '../components/helpers/home'

const today = LocalDate.parse('2026-12-18')

describe('guessLmpEpochDay', () => {
  test('周期第 1 天就是今天', () => {
    expect(guessLmpEpochDay(today.toEpochDay(), 1)).toBe(today.toEpochDay())
  })

  test('周期第 5 天是 4 天前', () => {
    expect(guessLmpEpochDay(today.toEpochDay(), 5)).toBe(
      today.minusDays(4).toEpochDay()
    )
  })

  test('没有周期数字时以今天兜底', () => {
    expect(guessLmpEpochDay(today.toEpochDay(), null)).toBe(today.toEpochDay())
  })
})

describe('isGuessedLmp', () => {
  test('保存的日期正好是推算值时，提示成立', () => {
    const guessed = LocalDate.ofEpochDay(
      guessLmpEpochDay(today.toEpochDay(), 8)
    ).toString()
    expect(isGuessedLmp(guessed, today.toEpochDay(), 8)).toBe(true)
  })

  test('用户手选了别的日期后，不再当成推算值', () => {
    expect(isGuessedLmp('2026-11-01', today.toEpochDay(), 8)).toBe(false)
  })

  test('没有日期时不提示', () => {
    expect(isGuessedLmp(null, today.toEpochDay(), 8)).toBe(false)
  })
})
