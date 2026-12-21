// 「备注搜索」到底能搜到哪些备注。
// 以前只认 CycleDay.note（当天那条独立的周期备注）：
// 写在体温、排卵试纸、干扰因素、房事、疼痛、情绪里的备注一条都搜不到，
// 只写过这些备注的人还会看到「还没有记过备注」——明明写了不少。
// 这几个症状的 schema 里才有 note 字段（黏液、宫颈、性欲、经量没有）
export const NOTE_SYMPTOMS = [
  'temperature',
  'lh',
  'disturbance',
  'sex',
  'pain',
  'mood',
]

const asText = (value) => (typeof value === 'string' ? value.trim() : '')

/**
 * 把一天里的所有备注摊平成一条条结果。
 * 顺序沿用入参（库里按日期从新到旧），同一天里「周期备注」排在各症状备注前面。
 *
 * @param {Array<object>} cycleDays 库里的一天（含 date）
 * @returns {Array<{date: string, symptom: string, note: string}>}
 */
export function collectNotes(cycleDays = []) {
  const notes = []
  ;(cycleDays || []).forEach((day) => {
    if (!day || !day.date) return

    const ownNote = asText(day.note && day.note.value)
    if (ownNote) notes.push({ date: day.date, symptom: 'note', note: ownNote })

    NOTE_SYMPTOMS.forEach((symptom) => {
      const block = day[symptom]
      const note = asText(block && block.note)
      if (note) notes.push({ date: day.date, symptom, note })
    })
  })
  return notes
}

// 关键字过滤：忽略首尾空白和大小写（英文备注、药名常混着写）。
// 空关键字直接返回全部，和搜索框清空后的行为一致
export function filterNotes(notes = [], query = '') {
  const list = notes || []
  const trimmed = String(query || '')
    .trim()
    .toLowerCase()
  if (!trimmed) return list
  return list.filter((item) =>
    String(item.note).toLowerCase().includes(trimmed)
  )
}

export default collectNotes
