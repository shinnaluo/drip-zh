import zh from '../i18n/zh.json'

// 文案是界面的一部分：导航路径写错、口径前后不一致，用户照着操作会
// 找不到入口。这条用例把已经踩过的坑钉住。
const values = Object.values(zh).filter((value) => typeof value === 'string')

describe('中文文案', () => {
  test('导航路径统一叫「设置 - 自定义」', () => {
    const wrong = values.filter((text) => text.includes('个性化'))
    expect(wrong).toEqual([])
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
})
