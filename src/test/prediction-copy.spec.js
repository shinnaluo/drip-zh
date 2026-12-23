import fs from 'fs'
import path from 'path'

// 这一轮抓的是「屏幕上说了、代码里没这回事」：
// 预测范围早在几轮前就换成了「最近 6 个周期的 5%–95% 分位，单侧最多 18 天」，
// 但统计页脚注和症状说明里还留着上游那套「标准差 <1.5 就收窄成 3 天」「误差 3 天或 5 天」；
// 首页的周期异常提示写着「>35 天 / <21 天」，实际判定是「偏离你自己的中位数 14 天」，
// 中位数偏小的人会看到「这个周期 33 天，>35 天」这种自相矛盾的一句话。
// 这里把文案和口径钉在一起，避免以后只改算法不改字。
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

const flatten = (node, prefix = '') =>
  Object.entries(node).reduce((all, [key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key
    return typeof value === 'object'
      ? { ...all, ...flatten(value, fullKey) }
      : { ...all, [fullKey]: value }
  }, {})

const zh = flatten(readZh())
const cycle = source('lib/cycle.js')
const cycleLength = source('lib/cycle-length.js')
const conception = source('lib/conception-probability.js')
const homeSource = source('components/home.js')

describe('预测范围的文案必须和算法同一套口径', () => {
  test('算法口径没被动过：6 个周期、单侧 18 天、5%–95% 分位', () => {
    // 6 这个窗口只在 cycle-length 里定义一次，另外两处必须引用它，
    // 否则改一处另两处不跟着变，预测中心和预测区间会指向不同样本
    expect(cycleLength).toContain('CYCLES_FOR_PREDICTION = 6')
    expect(cycle).toContain('CYCLES_FOR_PREDICTION,')
    expect(conception).toContain('CYCLES_FOR_PREDICTION,')
    expect(cycle).toContain('MAX_BAND = 18')
    expect(cycle).toContain('BAND_QUANTILES = [0.05, 0.95]')
    expect(cycleLength).not.toContain('slice(0, 6)')
    expect(conception).not.toContain('slice(0, 6)')
    // 首页的「不规律 / 偏离中位数 / 经期过长」也吃这 6 个样本，
    // 以前这里又写死一个 slice(0, 6)，常量一改就和预测各看各的样本
    expect(homeSource).not.toContain('slice(0, 6)')
    expect(homeSource).toContain('CYCLES_FOR_PREDICTION')
  })

  test('统计页脚注不再宣称「标准差 1.5 分界、3 天窗口」', () => {
    const footnote = zh['stats.footnote']
    expect(footnote).toContain('18 天')
    expect(footnote).not.toContain('1.5')
    expect(footnote).not.toContain('3 天的窗口')
    // 标准差确实还在页面上展示，脚注仍要解释它是什么
    expect(footnote).toContain('标准差')
  })

  test('症状说明不再写「误差范围为 3 天或 5 天」', () => {
    const text =
      zh['cycleDay.symptomEditModal.learnMore.symptoms.bleeding.description']
    expect(text).not.toContain('3 天或 5 天')
    expect(text).toContain('18 天')
  })
})

describe('周期异常提示必须说清「和谁比」', () => {
  test('文案带上中位数占位符', () => {
    expect(zh['labels.home.cycleAbnormalReasonLong']).toContain('{{median}}')
    expect(zh['labels.home.cycleAbnormalReasonShort']).toContain('{{median}}')
  })

  test('不再印「>35 天 / <21 天」这种和判定规则打架的阈值', () => {
    expect(zh['labels.home.cycleAbnormalReasonLong']).not.toContain('>35')
    expect(zh['labels.home.cycleAbnormalReasonShort']).not.toContain('<21')
  })

  test('首页把 personalMedian 一起传进文案', () => {
    const home = source('components/home.js')
    const longCall = home.slice(
      home.indexOf("t('labels.home.cycleAbnormalReasonLong'"),
      home.indexOf("t('labels.home.cycleAbnormalReasonLong'") + 200
    )
    const shortCall = home.slice(
      home.indexOf("t('labels.home.cycleAbnormalReasonShort'"),
      home.indexOf("t('labels.home.cycleAbnormalReasonShort'") + 200
    )
    expect(longCall).toContain('median: personalMedian')
    expect(shortCall).toContain('median: personalMedian')
    // 判定规则本身不变：偏离个人中位数 14 天
    expect(home).toContain('personalMedian + 14')
    expect(home).toContain('personalMedian - 14')
  })
})

describe('导入弹窗的按钮名对得上上面那两条说明', () => {
  test('第 1 条讲「保留现有」，按钮就叫「保留现有并导入」', () => {
    const message = zh['sideMenu.settings.data.import.dialog.message']
    expect(message).toContain('保留现有周期记录')
    expect(zh['sideMenu.settings.data.import.dialog.replace']).toContain(
      '保留现有'
    )
  })

  test('第 2 条讲「删除现有」，按钮就叫「删除现有并导入」', () => {
    const message = zh['sideMenu.settings.data.import.dialog.message']
    expect(message).toContain('删除现有全部周期记录')
    expect(zh['sideMenu.settings.data.import.dialog.delete']).toContain(
      '删除现有'
    )
  })
})
