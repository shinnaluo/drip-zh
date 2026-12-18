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

  test('顶栏按钮的无障碍文案用的是 header.* 下真实存在的键', () => {
    // t('openMenu') / t('goHome') 曾经查不到键，读屏会把键名直接念出来
    expect(zh['header.openMenu']).toBeTruthy()
    expect(zh['header.goHome']).toBeTruthy()
    expect(zh['openMenu']).toBeUndefined()
    expect(zh['goHome']).toBeUndefined()
  })

  test('经期提醒的天数不走 $t(shared.day) 嵌套（会多出一个空格）', () => {
    const nested = values.filter((text) => text.includes('$t(shared.day)'))
    expect(nested).toEqual([])
  })
})
