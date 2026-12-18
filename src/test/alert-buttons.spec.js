import fs from 'fs'
import path from 'path'

// 原生 Alert 改不了样式（深色皮肤下就是系统灰底 + 粉字），
// 而且不给按钮列表时安卓会自己补一个英文 "OK"。
// 现在所有弹窗都走 src/components/common/dialog.tsx，这里守住两条：
// 一是不许再出现 Alert.alert，二是弹窗宿主必须挂在 App 根上。
function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name)
    if (fs.statSync(full).isDirectory()) walk(full, acc)
    else if (/\.(js|tsx|ts)$/.test(name) && !/spec|__tests__/.test(name))
      acc.push(full)
  }
  return acc
}

describe('弹窗统一走应用内实现', () => {
  test('没有残留的 Alert.alert', () => {
    const root = path.join(__dirname, '..')
    const offenders = walk(root)
      .filter((file) => fs.readFileSync(file, 'utf8').includes('Alert.alert('))
      .map((file) => path.relative(root, file))

    expect(offenders).toEqual([])
  })

  test('App 根上挂了 DialogHost', () => {
    const app = fs.readFileSync(
      path.join(__dirname, '../components/app.js'),
      'utf8'
    )
    const { DialogHost } = require('../components/common/dialog')
    expect(typeof DialogHost).toBe('function')
    expect(app).toContain('<DialogHost />')
  })

  test('okButton() 给出中文「好的」', () => {
    const i18n = require('../i18n/i18n').default
    const okButton = require('../components/common/ok-button').default
    i18n.changeLanguage('zh-CN')
    expect(okButton()).toEqual([{ text: '好的' }])
  })
})
