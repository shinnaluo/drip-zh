import {
  ENCRYPTION_BACKUP_FILE,
  ENCRYPTION_COPY_FILE,
  replaceFileWithBackup,
  restoreBackupIfMissing,
  siblingPath,
} from '../lib/db-file-swap'

const TARGET = '/data/app/files/default.realm'
const COPY = siblingPath(TARGET, ENCRYPTION_COPY_FILE)
const BACKUP = siblingPath(TARGET, ENCRYPTION_BACKUP_FILE)

function createFakeFs(initialFiles = {}) {
  const files = new Map(Object.entries(initialFiles))
  return {
    files,
    exists: jest.fn(async (path) => files.has(path)),
    unlink: jest.fn(async (path) => {
      files.delete(path)
    }),
    moveFile: jest.fn(async (from, to) => {
      if (!files.has(from)) throw new Error(`ENOENT: ${from}`)
      files.set(to, files.get(from))
      files.delete(from)
    }),
  }
}

describe('换密钥时磁盘上始终留着一份能打开的库', () => {
  test('正常换位：新库顶到正式路径，旧库和临时文件都清干净', async () => {
    const fileSystem = createFakeFs({
      [TARGET]: '旧库',
      [COPY]: '新库',
    })

    await replaceFileWithBackup({
      targetPath: TARGET,
      copyPath: COPY,
      backupPath: BACKUP,
      fileSystem,
    })

    expect(fileSystem.files.get(TARGET)).toBe('新库')
    expect(fileSystem.files.has(BACKUP)).toBe(false)
    expect(fileSystem.files.has(COPY)).toBe(false)
  })

  test('新库顶不上去就回滚，原库原样留在正式路径上', async () => {
    const fileSystem = createFakeFs({
      [TARGET]: '旧库',
      [COPY]: '新库',
    })
    fileSystem.moveFile.mockImplementation(async (from, to) => {
      if (from === COPY) throw new Error('磁盘满了')
      fileSystem.files.set(to, fileSystem.files.get(from))
      fileSystem.files.delete(from)
    })

    await expect(
      replaceFileWithBackup({
        targetPath: TARGET,
        copyPath: COPY,
        backupPath: BACKUP,
        fileSystem,
      })
    ).rejects.toThrow('磁盘满了')

    expect(fileSystem.files.get(TARGET)).toBe('旧库')
    expect(fileSystem.files.has(BACKUP)).toBe(false)
  })

  test('启动时正式路径是空的、备份还在：把备份放回去，不许新开空库', async () => {
    const fileSystem = createFakeFs({ [BACKUP]: '旧库' })

    const didRestore = await restoreBackupIfMissing({
      targetPath: TARGET,
      backupPath: BACKUP,
      fileSystem,
    })

    expect(didRestore).toBe(true)
    expect(fileSystem.files.get(TARGET)).toBe('旧库')
    expect(fileSystem.files.has(BACKUP)).toBe(false)
  })

  test('两边都在（新库已就位只差清理）：保留新库，删掉多余备份', async () => {
    const fileSystem = createFakeFs({
      [TARGET]: '新库',
      [BACKUP]: '旧库',
    })

    const didRestore = await restoreBackupIfMissing({
      targetPath: TARGET,
      backupPath: BACKUP,
      fileSystem,
    })

    expect(didRestore).toBe(false)
    expect(fileSystem.files.get(TARGET)).toBe('新库')
    expect(fileSystem.files.has(BACKUP)).toBe(false)
  })

  test('没有备份时启动不做任何事（正常路径）', async () => {
    const fileSystem = createFakeFs({ [TARGET]: '库' })

    const didRestore = await restoreBackupIfMissing({
      targetPath: TARGET,
      backupPath: BACKUP,
      fileSystem,
    })

    expect(didRestore).toBe(false)
    expect(fileSystem.unlink).not.toHaveBeenCalled()
    expect(fileSystem.moveFile).not.toHaveBeenCalled()
    expect(fileSystem.files.get(TARGET)).toBe('库')
  })

  test('siblingPath 只换同一目录下的文件名', () => {
    expect(siblingPath(TARGET, 'x.realm')).toBe('/data/app/files/x.realm')
  })
})
