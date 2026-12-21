import fs from 'fs'
import path from 'path'

import { assertHasRows } from '../lib/import-export/assert-has-rows'

const read = (file) =>
  fs.readFileSync(path.join(__dirname, '..', file), { encoding: 'utf8' })

describe('导入空文件', () => {
  test('只有表头、没有任何数据行要拦下来', () => {
    // 「删除并导入」是先清库再写入，空文件放行等于一键清空数据
    expect(() => assertHasRows([])).toThrow('EMPTY_IMPORT_FILE')
  })

  test('有数据行就放行', () => {
    expect(assertHasRows([{ date: '2026-12-01' }])).toHaveLength(1)
  })

  test('解析入口确实调用了这道闸', () => {
    const source = read('lib/import-export/import-from-csv.js')
    // 解析出来的行先去重（同一天多行会合并），闸门一定要卡在真正入库的那份上
    expect(source).toContain('assertHasRows(uniqueCycleDays)')
    expect(source).toContain('dedupeRowsByDate(cycleDays)')
    expect(source).toContain('import.error.emptyFile')
  })
})

describe('导入弹窗的按钮', () => {
  const source = read('components/settings/data-management/import-data.js')

  test('危险动作标成 destructive，交给弹窗画深一档', () => {
    expect(source).toContain("style: 'destructive'")
  })

  test('取消排最后，不再按平台挪动顺序', () => {
    const cancelIndex = source.indexOf("style: 'cancel'")
    const replaceIndex = source.indexOf("text: t('dialog.replace')")
    const deleteIndex = source.indexOf("text: t('dialog.delete')")
    expect(replaceIndex).toBeLessThan(deleteIndex)
    expect(deleteIndex).toBeLessThan(cancelIndex)
    expect(source).not.toContain('buttons[2], buttons[1]')
  })
})
