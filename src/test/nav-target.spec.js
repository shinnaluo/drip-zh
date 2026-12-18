import { isTabTarget } from '../lib/nav-target'

const pages = [
  { component: 'Home', isInMenu: true, parent: 'Home' },
  { component: 'Calendar', isInMenu: true, parent: 'Home' },
  { component: 'SettingsMenu', isInMenu: true, parent: 'Home' },
  { component: 'About', parent: 'SettingsMenu' },
  { component: 'CycleDay', parent: 'Calendar' },
]

describe('isTabTarget', () => {
  it('底栏的页面按 tab 处理', () => {
    expect(isTabTarget(pages, 'Home')).toBe(true)
    expect(isTabTarget(pages, 'Calendar')).toBe(true)
    expect(isTabTarget(pages, 'SettingsMenu')).toBe(true)
  })

  it('子页不按 tab 处理，走压栈', () => {
    expect(isTabTarget(pages, 'About')).toBe(false)
    expect(isTabTarget(pages, 'CycleDay')).toBe(false)
  })

  it('未知页面不当作 tab（别名页兜底回首页，不能清栈）', () => {
    expect(isTabTarget(pages, 'TemperatureEditView')).toBe(false)
  })
})
