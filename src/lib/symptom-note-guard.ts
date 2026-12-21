import { parseTemperatureInput } from './parse-temperature'

// 体温与排卵试纸的「数值」是必填：库里这两条的 value 不是可选字段，
// 没数值时整条记录（连备注一起）无处可放。
// 以前「只写了备注、没填数值」保存后，弹窗照常关掉、还提示「已保存」，
// 备注就这么静默消失了。这里先把这种情况识别出来，交给界面显式问一句。
export const NOTE_ONLY_SYMPTOMS = ['temperature', 'lh']

interface GuardInput {
  data?: { note?: unknown; value?: unknown } | null
  symptom: string
}

export const noteWithoutValue = ({ data, symptom }: GuardInput): boolean => {
  if (!NOTE_ONLY_SYMPTOMS.includes(symptom)) return false

  const note = data?.note
  // 空白备注本来就没有内容，谈不上「丢」
  if (typeof note !== 'string' || !note.trim()) return false

  if (symptom === 'temperature') {
    // 逗号小数、空串、非数字都按「没填」，与保存时同一个解析入口
    return parseTemperatureInput(data?.value) === null
  }

  return typeof data?.value !== 'number'
}
