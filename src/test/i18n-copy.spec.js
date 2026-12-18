import zh from '../i18n/zh.json'

// 文案是界面的一部分：导航路径写错、口径前后不一致，用户照着操作会
// 找不到入口。这条用例把已经踩过的坑钉住。
const values = Object.values(zh).filter((value) => typeof value === 'string')

describe('中文文案', () => {
  test('菜单名统一叫「自定义」，不再出现「个性化」', () => {
    const wrong = values.filter((text) => text.includes('个性化'))
    expect(wrong).toEqual([])
  })

  test('导航路径一律用箭头分隔', () => {
    const hyphenPaths = values.filter((text) => /设置\s*-\s*/.test(text))
    expect(hyphenPaths).toEqual([])
  })

  test('基础体温的睡眠时长口径只有一套（3 小时）', () => {
    const texts = values.filter((text) => text.includes('基础体温'))
    const six = texts.filter((text) => text.includes('6 小时'))
    expect(six).toEqual([])
  })

  test('提醒正文没有缺字', () => {
    expect(
      zh['sideMenu.settings.reminders.temperatureReminder.notification']
    ).toBe('是该记录你的晨起体温了')
  })

  test('同一个功能只有一个名字：经期预测 / 月经提醒', () => {
    // 开关标题叫「经期预测」，提示里却写「周期预测」，用户照着去设置里找不到
    expect(values.filter((text) => text.includes('周期预测'))).toEqual([])
    // 设置页标题是「下次月经提醒」，别处又写「经期提醒」
    expect(values.filter((text) => text.includes('经期提醒'))).toEqual([])
  })

  test('文案里点名的按钮就是界面上那个按钮', () => {
    // 「包含设置」不存在，导出页的勾选项叫「一并导出设置（换机还原用）」
    expect(values.filter((text) => text.includes('包含设置'))).toEqual([])
    expect(zh['sideMenu.settings.data.export.withSettings']).toBe(
      '一并导出设置（换机还原用）'
    )
  })

  test('顶栏按钮的无障碍文案用的是 header.* 下真实存在的键', () => {
    // t('openMenu') / t('goHome') 曾经查不到键，读屏会把键名直接念出来
    expect(zh['header.openMenu']).toBeTruthy()
    expect(zh['header.goHome']).toBeTruthy()
    const keys = Object.keys(zh)
    expect(keys).not.toContain('openMenu')
    expect(keys).not.toContain('goHome')
  })

  test('经期提醒的天数不走 $t(shared.day) 嵌套（会多出一个空格）', () => {
    const nested = values.filter((text) => text.includes('$t(shared.day)'))
    expect(nested).toEqual([])
  })
})
