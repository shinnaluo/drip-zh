import fs from 'fs'
import path from 'path'

// Alert.alert 只传两个参数时，安卓弹窗右下角会写死成英文 "OK"，
// 中文界面里就冒出个英文按钮。这里扫一遍，逼所有弹窗都带上自己的按钮文案。
function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name)
    if (fs.statSync(full).isDirectory()) walk(full, acc)
    else if (/\.(js|tsx|ts)$/.test(name) && !/spec|__tests__/.test(name))
      acc.push(full)
  }
  return acc
}

function topLevelCommas(inner) {
  let depth = 0
  let commas = 0
  for (const ch of inner) {
    if ('([{'.includes(ch)) depth += 1
    else if (')]}'.includes(ch)) depth -= 1
    else if (ch === ',' && depth === 0) commas += 1
  }
  return commas
}

describe('系统弹窗的按钮文案', () => {
  test('没有只传标题和正文的 Alert.alert', () => {
    const root = path.join(__dirname, '..')
    const offenders = []

    walk(root).forEach((file) => {
      const source = fs.readFileSync(file, 'utf8')
      let index = source.indexOf('Alert.alert(')
      while (index !== -1) {
        const start = index + 'Alert.alert('.length
        let depth = 1
        let cursor = start
        while (cursor < source.length && depth > 0) {
          if (source[cursor] === '(') depth += 1
          else if (source[cursor] === ')') depth -= 1
          cursor += 1
        }
        const inner = source.slice(start, cursor - 1)
        if (topLevelCommas(inner) < 2) {
          offenders.push(
            `${path.relative(root, file)}:${
              source.slice(0, index).split('\n').length
            }`
          )
        }
        index = source.indexOf('Alert.alert(', cursor)
      }
    })

    expect(offenders).toEqual([])
  })
})

describe('弹窗按钮走统一入口', () => {
  test('okButton() 给出中文「好的」', () => {
    const i18n = require('../i18n/i18n').default
    const okButton = require('../components/common/ok-button').default
    i18n.changeLanguage('zh-CN')
    expect(okButton()).toEqual([{ text: '好的' }])
  })
})
