import fs from 'fs'
import path from 'path'

import { appendSettingsLine } from '../lib/import-export/settings-line'

// 「导出数据」勾了一并导出设置时，设置是文件末尾的 #settings 行。
// 读 AsyncStorage 失败以前被 catch 成 null，appendSettingsLine 于是原样
// 返回 CSV —— 文件里一行设置都没有，文件名却还带「-settings」，
// 两条导出路径也都提示成功。换机导入才发现十几项开关全要重设。
const source = fs.readFileSync(
  path.join(
    __dirname,
    '..',
    'components/settings/data-management/export-data.js'
  ),
  { encoding: 'utf8' }
)
const zh = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'i18n/zh.json'), {
    encoding: 'utf8',
  })
)

describe('appendSettingsLine 在设置缺失时确实什么都不加', () => {
  test('settings 为 null 时原样返回，这正是静默失败藏身的地方', () => {
    expect(appendSettingsLine('date,note.value\n', null)).toBe(
      'date,note.value\n'
    )
  })
})

describe('导出数据不能把「设置没读出来」当成功', () => {
  test('失败要带回调用方', () => {
    expect(source).toContain('const settingsFailed = !settings')
    expect(source).toContain('settingsFailed,')
  })

  test('文件里没有设置时，文件名不再带 -settings 后缀', () => {
    expect(source).toContain('fileName: getFileName(!settingsFailed)')
    expect(source).toContain('collectSettings().catch(() => null)')
  })

  test('保存到本地与分享两条路都要说出来', () => {
    const warnings = source.match(/t\('settingsFailedWarning'\)/g) || []
    expect(warnings).toHaveLength(2)
    expect(
      zh['sideMenu.settings.data.export.settingsFailedWarning']
    ).toBeTruthy()
  })
})
