#!/usr/bin/env node
/**
 * 检查 src 下所有相对路径 import 是否真的能解析到文件。
 *
 * 起因：删掉 helpers/home.js 里的 getOrdinalSuffix 之后，chart/cycle-day-label.js
 * 还 import 着它 —— tsc 不检查 .js，eslint 也没开 import/no-unresolved，
 * jest 又没有渲染图表的用例，于是一个「删了函数但没删引用」的改动一路绿灯进了包。
 * 这个脚本只做一件事：任何 import 不到的东西，直接让 CI 红。
 */
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const SRC = path.join(ROOT, 'src')
const EXTENSIONS = [
  '',
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '/index.js',
  '/index.tsx',
  '/index.ts',
]

const walk = (dir, files = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, files)
    else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) files.push(full)
  }
  return files
}

const resolves = (specifier, fromFile) => {
  const base = specifier.startsWith('@/')
    ? path.join(SRC, specifier.slice(2))
    : path.resolve(path.dirname(fromFile), specifier)
  return EXTENSIONS.some((suffix) => {
    const candidate = base + suffix
    return fs.existsSync(candidate) && fs.statSync(candidate).isFile()
  })
}

const IMPORT_RE = /(?:from\s+|require\()\s*['"](\.[^'"]+|@\/[^'"]+)['"]/g

const problems = []
for (const file of walk(SRC)) {
  const content = fs.readFileSync(file, 'utf8')
  for (const match of content.matchAll(IMPORT_RE)) {
    const specifier = match[1]
    if (!resolves(specifier, file)) {
      problems.push(`${path.relative(ROOT, file)} -> ${specifier}`)
    }
  }
}

if (problems.length) {
  console.error('以下相对/别名 import 解析不到文件：')
  problems.forEach((line) => console.error(`  ${line}`))
  process.exit(1)
}

console.log('相对 import 全部解析成功')
