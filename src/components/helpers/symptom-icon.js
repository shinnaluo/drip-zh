// 新增症状没有独立字形，复用已有字形的图标，避免出现空白方块
const ICON_ALIASES = {
  lh: 'mucus',
  disturbance: 'mood',
}

export const getSymptomIcon = (symptom) =>
  `drip-icon-${ICON_ALIASES[symptom] || symptom}`
