import { noteWithoutValue } from '../lib/symptom-note-guard'

describe('体温 / 排卵试纸只写备注不填数值', () => {
  test('体温只写了备注：要拦一下，别让备注静默消失', () => {
    expect(
      noteWithoutValue({
        symptom: 'temperature',
        data: { note: '起夜三次', value: '' },
      })
    ).toBe(true)
  })

  test('体温备注 + 正常数值：照常保存', () => {
    expect(
      noteWithoutValue({
        symptom: 'temperature',
        data: { note: '睡得还行', value: '36.55' },
      })
    ).toBe(false)
  })

  test('体温用逗号写小数也算填了数值', () => {
    expect(
      noteWithoutValue({
        symptom: 'temperature',
        data: { note: '手抖', value: '36,6' },
      })
    ).toBe(false)
  })

  test('体温填了识别不了的字符：等于没填，要拦', () => {
    expect(
      noteWithoutValue({
        symptom: 'temperature',
        data: { note: '忘了量', value: 'abc' },
      })
    ).toBe(true)
  })

  test('排卵试纸只写了备注：同样要拦', () => {
    expect(
      noteWithoutValue({
        symptom: 'lh',
        data: { note: '第二条线很浅', value: null },
      })
    ).toBe(true)
  })

  test('排卵试纸备注 + 选了强弱：照常保存', () => {
    expect(
      noteWithoutValue({
        symptom: 'lh',
        data: { note: '第二条线很浅', value: 1 },
      })
    ).toBe(false)
  })

  test('只有空白的备注不算「丢了内容」', () => {
    expect(
      noteWithoutValue({
        symptom: 'temperature',
        data: { note: '   ', value: '' },
      })
    ).toBe(false)
  })

  test('其它症状的备注本来就能单独存，不拦', () => {
    expect(
      noteWithoutValue({ symptom: 'pain', data: { note: '腰酸', value: null } })
    ).toBe(false)
    expect(
      noteWithoutValue({
        symptom: 'note',
        data: { note: '下周三复查', value: null },
      })
    ).toBe(false)
  })

  test('没有 data 时不误报', () => {
    expect(noteWithoutValue({ symptom: 'temperature' })).toBe(false)
  })
})
