import fs from 'fs'
import path from 'path'

const zh = require('../i18n/zh.json')

// useTranslation(null, { keyPrefix: 'sideMenu.settings.data.export' }) 之后，
// t('title') 会被拼成 sideMenu.settings.data.export.title。
// 如果这时候拿 t 去查根级键（比如 t('shared.ok')），查不到就会把整串大写键名
// 直接印在界面上——弹窗按钮曾因此变成 SIDEMENU…SHARED.OK。
// 这个用例把「带前缀的 t 只能查前缀下的键」变成硬约束。
function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name)
    if (fs.statSync(full).isDirectory()) walk(full, acc)
    else if (/\.(js|tsx|ts)$/.test(name) && !/spec|__tests__/.test(name))
      acc.push(full)
  }
  return acc
}

function exists(key) {
  if (Object.prototype.hasOwnProperty.call(zh, key)) return true
  return ['_one', '_other', '_zero', '_many', '_two'].some((s) =>
    Object.prototype.hasOwnProperty.call(zh, key + s)
  )
}

describe('keyPrefix 与翻译键', () => {
  test('带 keyPrefix 的文件不会去查前缀之外的键', () => {
    const root = path.join(__dirname, '..')
    const offenders = []

    walk(root).forEach((file) => {
      const source = fs.readFileSync(file, 'utf8')
      const prefixes = [...source.matchAll(/keyPrefix:\s*'([^']+)'/g)].map(
        (m) => m[1]
      )
      if (!prefixes.length) return

      // 只认裸写的 t('…')：i18n.t('…') 用的是全局实例，不受 prefix 影响
      for (const match of source.matchAll(/(?<![\w.])t\('([^']+)'/g)) {
        const key = match[1]
        if (key.includes('${')) continue
        const ok = prefixes.some((prefix) => exists(`${prefix}.${key}`))
        if (!ok) {
          const line = source.slice(0, match.index).split('\n').length
          offenders.push(`${path.relative(root, file)}:${line} ${key}`)
        }
      }
    })

    expect(offenders).toEqual([])
  })
})
