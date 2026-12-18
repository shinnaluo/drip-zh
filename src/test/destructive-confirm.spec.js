import fs from 'fs'
import path from 'path'

// 上一轮把「删除并导入」标成了 danger（深一档的实底），
// 但还有两处真正会毁数据的确认是普通粉底，跟「好的」长得一模一样。
// 这里把「不可逆的确认必须 destructive」钉住，避免以后再漏。
const source = (relativePath) =>
  fs.readFileSync(path.join(__dirname, '..', relativePath), {
    encoding: 'utf8',
  })

const readZh = () =>
  JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'i18n/zh.json'), {
      encoding: 'utf8',
    })
  )

// 抓 showDialog(...) 里带某段文案的那个按钮对象：style 写在这段文案之后，
// 所以从文案位置往后取一小段窗口来判断
function buttonWithText(fileSource, textExpression) {
  const start = fileSource.indexOf(textExpression)
  expect(start).toBeGreaterThan(-1)
  return fileSource.slice(start, start + 200)
}

describe('不可逆操作的最后确认', () => {
  test('清空所有数据的确认是 destructive', () => {
    const file = 'components/settings/data-management/delete-data.js'
    const block = buttonWithText(source(file), "t('dialog.confirm')")
    expect(block).toContain("style: 'destructive'")
  })

  test('忘记密码后真删数据的确认是 destructive', () => {
    const file = 'components/password-prompt.js'
    const block = buttonWithText(source(file), "t('deleteDataDialog.confirm')")
    expect(block).toContain("style: 'destructive'")
  })

  test('恢复备份的确认是 destructive，且写清是哪一份', () => {
    const file = 'components/settings/data-management/backup-list.js'
    const text = source(file)
    expect(text).toContain(
      "t('confirmMessage', { name: formatStamp(file.name) })"
    )
    expect(buttonWithText(text, "t('confirm')")).toContain(
      "style: 'destructive'"
    )
    expect(readZh()['sideMenu.settings.data.backup.confirmMessage']).toContain(
      '{{name}}'
    )
  })

  test('普通确认（保存成功这类）保持 primary，不滥用红色', () => {
    const exportFile = source(
      'components/settings/data-management/export-data.js'
    )
    const block = buttonWithText(exportFile, "t('save.successMessage')")
    expect(block).not.toContain("style: 'destructive'")
  })
})
