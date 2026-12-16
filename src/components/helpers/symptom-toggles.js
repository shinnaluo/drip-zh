import {
  cervixTrackingCategoryObservable,
  desireTrackingCategoryObservable,
  disturbanceTrackingCategoryObservable,
  lhTrackingCategoryObservable,
  moodTrackingCategoryObservable,
  mucusTrackingCategoryObservable,
  noteTrackingCategoryObservable,
  painTrackingCategoryObservable,
  sexTrackingCategoryObservable,
  temperatureTrackingCategoryObservable,
} from '../../local-storage'

// 症状 → 对应开关。经期（bleeding）没有开关，永远是开的。
export const SYMPTOM_TOGGLES = {
  temperature: temperatureTrackingCategoryObservable,
  sex: sexTrackingCategoryObservable,
  mucus: mucusTrackingCategoryObservable,
  cervix: cervixTrackingCategoryObservable,
  desire: desireTrackingCategoryObservable,
  pain: painTrackingCategoryObservable,
  mood: moodTrackingCategoryObservable,
  note: noteTrackingCategoryObservable,
  lh: lhTrackingCategoryObservable,
  disturbance: disturbanceTrackingCategoryObservable,
}

export const isSymptomToggleOn = (symptom) => {
  const toggle = SYMPTOM_TOGGLES[symptom]
  return toggle ? Boolean(toggle.value) : true
}
