jest.mock('react-native-share', () => ({ default: { open: jest.fn() } }))
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)
jest.mock('react-native-simple-toast', () => ({ show: jest.fn(), SHORT: 1 }))
jest.mock('../db', () => ({
  getCycleDaysSortedByDate: () => [],
  getSchema: () => ({ CycleDay: { schema: [] } }),
  tryToImportWithoutDelete: jest.fn(),
  tryToImportWithDelete: jest.fn(),
  updateCycleStartsForAllCycleDays: jest.fn(),
}))
jest.mock('../local-storage', () => ({
  reloadSettings: jest.fn(),
  loadThemeMode: jest.fn(async () => 'light'),
  hasEncryptionObservable: () => false,
  BACKUP_LIMIT_OPTIONS: [3, 5, 10],
  saveBackupLimit: jest.fn(),
  getBackupLimit: async () => 3,
}))
jest.mock('../notifications/setup-reminders', () => ({
  refreshReminders: jest.fn(),
}))
jest.mock('../theme', () => ({
  loadThemeMode: jest.fn(async () => 'light'),
  applyThemeMode: jest.fn(),
}))
jest.mock('@dr.pogodin/react-native-fs', () => ({
  TemporaryDirectoryPath: '/tmp',
  copyFile: jest.fn(),
  readFile: jest.fn(),
  DocumentDirectoryPath: '/docs',
  exists: jest.fn(async () => false),
  readDir: jest.fn(async () => []),
  unlink: jest.fn(),
  writeFile: jest.fn(),
  mkdir: jest.fn(),
  moveFile: jest.fn(),
  stat: jest.fn(async () => ({ mtime: 0, size: 0 })),
}))
jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(),
  saveDocuments: jest.fn(),
  types: { csv: 'text/csv' },
  isErrorWithCode: () => false,
}))

import fs from 'fs'
import path from 'path'
import React from 'react'
import { render } from '@testing-library/react-native'
import DataManagement from '../components/settings/data-management/data-management'

// 备份列表曾经整份文件忘了写 export default：默认导入拿到的是空对象，
// 一进「设置 → 数据」就整页变成「出错了」，而单测、类型检查、构建全都发现不了。
describe('数据管理页', () => {
  test('能正常渲染，不再是「出错了」', () => {
    const { getAllByText } = render(<DataManagement navigate={() => {}} />)
    expect(getAllByText('导入数据').length).toBeGreaterThan(0)
    expect(getAllByText('导出数据').length).toBeGreaterThan(0)
  })
})

describe('组件文件必须导出', () => {
  function walk(dir, acc = []) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name)
      if (fs.statSync(full).isDirectory()) walk(full, acc)
      else if (/\.(js|tsx|ts)$/.test(name)) acc.push(full)
    }
    return acc
  }

  test('默认导入的模块里确实有 export default', () => {
    const root = path.join(__dirname, '..')
    const files = walk(root)
    function resolve(from, spec) {
      const base = path.resolve(path.dirname(from), spec)
      const candidates = [
        base,
        `${base}.js`,
        `${base}.ts`,
        `${base}.tsx`,
        path.join(base, 'index.js'),
        path.join(base, 'index.ts'),
        path.join(base, 'index.tsx'),
      ]
      return candidates.find(
        (file) => fs.existsSync(file) && fs.statSync(file).isFile()
      )
    }

    const mismatches = []
    files.forEach((file) => {
      const source = fs.readFileSync(file, 'utf8')
      const pattern =
        /import\s+([A-Za-z_$][\w$]*)\s*(?:,[^\n]*)?\s*from\s*'([^']+)'/g
      let match = pattern.exec(source)
      while (match) {
        const target = match[2].startsWith('.') ? resolve(file, match[2]) : null
        if (target && !target.endsWith('.json')) {
          const targetSource = fs.readFileSync(target, 'utf8')
          if (!/export\s+default/.test(targetSource)) {
            mismatches.push(
              `${path.relative(root, file)} 默认导入 ${
                match[2]
              }，但它没有 export default`
            )
          }
        }
        match = pattern.exec(source)
      }
    })

    expect(mismatches).toEqual([])
  })

  test('src/components 下没有「写了组件却没导出」的文件', () => {
    const root = path.join(__dirname, '..', 'components')
    const missing = walk(root).filter(
      (file) => !/^\s*export\b/m.test(fs.readFileSync(file, 'utf8'))
    )
    expect(missing.map((file) => path.relative(root, file))).toEqual([])
  })
})
