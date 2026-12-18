// 日历格子里的经期底是固定色阶（浅→深粉），不随深浅色主题变化，
// 所以格子里的数字只能用固定前景色。以前一律白字：
// 最浅两档（#F7B9C8 / #EF83A0）上白字对比只有 1.6:1 和 2.3:1，
// 白天在户外基本看不清。这里按实际对比度挑更可读的那一个。

const channel = (value) => {
  const ratio = value / 255
  return ratio <= 0.03928
    ? ratio / 12.92
    : Math.pow((ratio + 0.055) / 1.055, 2.4)
}

export function relativeLuminance(hex) {
  const clean = String(hex || '').replace('#', '')
  if (clean.length !== 6) return 0
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  if ([r, g, b].some((value) => Number.isNaN(value))) return 0
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrastRatio(hexA, hexB) {
  const a = relativeLuminance(hexA)
  const b = relativeLuminance(hexB)
  const lighter = Math.max(a, b)
  const darker = Math.min(a, b)
  return (lighter + 0.05) / (darker + 0.05)
}

export function pickReadableTextColor(backgroundHex, lightHex, darkHex) {
  return contrastRatio(backgroundHex, lightHex) >=
    contrastRatio(backgroundHex, darkHex)
    ? lightHex
    : darkHex
}
