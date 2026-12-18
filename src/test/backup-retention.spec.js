import fs from 'fs'
import path from 'path'

import {
  selectBackupsToPrune,
  sortBackupsDesc,
  stampOf,
} from '../lib/import-export/backup-retention'

const file = (name, mtime) => ({ name, mtime, path: `/backups/${name}` })

const source = (relativePath) =>
  fs.readFileSync(path.join(__dirname, '..', relativePath), {
    encoding: 'utf8',
  })

describe('备份保留策略', () => {
  test('从文件名还原时间戳（兼容到分钟的老文件）', () => {
    expect(stampOf('drip-data-backup-20261208T093015.csv')).toBe(
      '20261208T093015'
    )
    expect(stampOf('drip-data-backup-20261208T0930.csv')).toBe('20261208T0930')
    expect(stampOf('nonsense.csv')).toBe('')
  })

  test('按 mtime 从新到旧', () => {
    const sorted = sortBackupsDesc([
      file('drip-data-backup-20261201T090000.csv', 100),
      file('drip-data-backup-20261203T090000.csv', 300),
      file('drip-data-backup-20261202T090000.csv', 200),
    ])
    expect(sorted.map((item) => item.name)).toEqual([
      'drip-data-backup-20261203T090000.csv',
      'drip-data-backup-20261202T090000.csv',
      'drip-data-backup-20261201T090000.csv',
    ])
  })

  test('没有 mtime 时按文件名时间戳排序，不把最新那份当旧的删掉', () => {
    const sorted = sortBackupsDesc([
      file('drip-data-backup-20261201T090000.csv'),
      file('drip-data-backup-20261203T090000.csv'),
      file('drip-data-backup-20261202T090000.csv'),
    ])
    expect(sorted[0].name).toBe('drip-data-backup-20261203T090000.csv')
    expect(selectBackupsToPrune(sorted, 1).map((item) => item.name)).toEqual([
      'drip-data-backup-20261201T090000.csv',
      'drip-data-backup-20261202T090000.csv',
    ])
  })

  test('超出上限的才裁剪，刚好等于上限时一个不删', () => {
    const files = [
      file('drip-data-backup-20261201T090000.csv', 100),
      file('drip-data-backup-20261202T090000.csv', 200),
      file('drip-data-backup-20261203T090000.csv', 300),
    ]
    expect(selectBackupsToPrune(files, 3)).toEqual([])
    expect(selectBackupsToPrune(files, 2).map((item) => item.name)).toEqual([
      'drip-data-backup-20261201T090000.csv',
    ])
  })

  test('上限读不出来时宁可不删（以前 slice(0) 会把备份删光）', () => {
    const files = [file('drip-data-backup-20261203T090000.csv', 300)]
    expect(selectBackupsToPrune(files, 0)).toEqual([])
    expect(selectBackupsToPrune(files, undefined)).toEqual([])
    expect(selectBackupsToPrune(files, NaN)).toEqual([])
  })

  test('调小份数后立刻裁剪，不再出现「已存 10 / 最多 3 份」', () => {
    expect(source('components/settings/data-management/backup.js')).toContain(
      'export async function pruneBackups'
    )
    const list = source('components/settings/data-management/backup-list.js')
    expect(list).toContain('await pruneBackups()')
    // 裁剪后列表也要刷新，否则列表仍挂着被删掉的条目
    expect(list).toContain('await load()')
  })
})
