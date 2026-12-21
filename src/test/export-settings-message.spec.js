import fs from 'fs'
import path from 'path'

// 「保存到本机」的开关默认是关的（关着时文件里只有周期记录）。
// 以前成功提示不看开关，一口咬定「记录与各项设置都在这个文件里」：
// 用户以为做完了全量备份，换机导入才发现提醒、外观、模式全要重设。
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

const prefix = 'sideMenu.settings.data.export.'

describe('保存到本机的成功提示要跟着「一并导出设置」开关走', () => {
  test('不带设置时换用只讲记录的那条文案', () => {
    expect(source).toContain(
      'withSettings\n            ? t(' +
        "'save.successMessage')" +
        '\n            : ' +
        "t('save.successMessageDataOnly')"
    )
  })

  test('两条文案都在，且「各项设置都在这个文件里」只留给带设置那条', () => {
    const withSettings = zh[`${prefix}save.successMessage`]
    const dataOnly = zh[`${prefix}save.successMessageDataOnly`]

    expect(withSettings).toContain('各项设置都在这个文件里')
    expect(dataOnly).toContain('只有周期记录，没有设置')
    expect(dataOnly).not.toContain('各项设置都在这个文件里')
  })

  test('不带设置时要告诉用户怎么重存一份带设置的', () => {
    const dataOnly = zh[`${prefix}save.successMessageDataOnly`]
    expect(dataOnly).toContain('一并导出设置（换机还原用）')
    expect(zh[`${prefix}withSettings`]).toContain('一并导出设置')
  })

  test('开关默认关闭这件事仍然成立（默认导出给分析用）', () => {
    expect(source).toContain(
      'const [withSettings, setWithSettings] = useState(false)'
    )
  })
})
