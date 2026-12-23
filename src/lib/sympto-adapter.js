import getFertilityStatus from 'sympto'
import cycleModule from './cycle'
import {
  fertilityTrackingObservable,
  useCervixAsSecondarySymptomObservable,
} from '../local-storage'
import i18n from '../i18n/i18n'

export function getFertilityStatusForDay(dateString) {
  if (!fertilityTrackingObservable.value) {
    return
  }

  // 只有经期数据时，sympto 从周期第 4 天起会把每天都判为「易孕期」，
  // 与受孕概率卡的数字直接冲突。没有症状数据就不给判定。
  try {
    const { hasFertilitySymptoms } = require('../db')
    if (hasFertilitySymptoms && !hasFertilitySymptoms()) return
  } catch {
    // 测试环境没有 db 模块时按有数据处理，保持原行为
  }

  const status = getCycleStatusForDay(dateString)
  if (!status)
    return {
      status: i18n.t('cycleDay.fertilityStatus.fertile'),
      phase: null,
      statusText: i18n.t('cycleDay.fertilityStatus.unknown'),
    }

  const phases = Object.keys(status.phases)
  const phaseNameForDay = phases.find((phaseName) => {
    const phase = status.phases[phaseName]
    const dayIsAfterPhaseStart = dateString >= phase.start.date
    let dayIsBeforePhaseEnd
    if (phase.end) {
      dayIsBeforePhaseEnd = dateString <= phase.end.date
    } else {
      dayIsBeforePhaseEnd = true
    }
    return dayIsAfterPhaseStart && dayIsBeforePhaseEnd
  })

  // if there's only cycle data for the pre phase and the target day is after its end,
  // the day is in the peri phase
  if (phases.length === 1 && phases[0] === 'preOvulatory' && !phaseNameForDay) {
    return formatStatus('periOvulatory', dateString, {
      phases: { periOvulatory: {} },
    })
  }

  return formatStatus(phaseNameForDay, dateString, status)
}

export function getCycleStatusForDay(dateString, opts = {}) {
  if (!fertilityTrackingObservable.value) {
    return
  }

  const { getCycleForDay, getCyclesBefore, getPreviousCycle } = cycleModule()

  const cycle = getCycleForDay(dateString)
  if (!cycle) return null

  const cycleInfo = { cycle: formatCycleForSympto(cycle) }

  const previousCycle = getPreviousCycle(dateString)

  if (previousCycle) {
    cycleInfo.previousCycle = formatCycleForSympto(previousCycle)
  }
  if (previousCycle && !opts.excludeEarlierCycles) {
    const earlierCycles = getCyclesBefore(previousCycle[0])
    if (earlierCycles) {
      cycleInfo.earlierCycles = earlierCycles.map(formatCycleForSympto)
    }
  }

  cycleInfo.secondarySymptom = useCervixAsSecondarySymptomObservable.value
    ? 'cervix'
    : 'mucus'

  return getFertilityStatus(cycleInfo)
}

function formatStatus(phaseNameForDay, dateString, status) {
  const mapping = {
    preOvulatory: () => {
      return {
        status: i18n.t('cycleDay.fertilityStatus.infertile'),
        phase: 1,
        statusText: i18n.t('cycleDay.fertilityStatus.preOvu'),
      }
    },
    periOvulatory: (dayString, phaseStatus) => {
      //there might not actually be any data for the phase
      const phaseEnd = phaseStatus.phases.periOvulatory?.end

      if (phaseEnd && phaseEnd.date === dayString) {
        return {
          status: i18n.t('cycleDay.fertilityStatus.fertileUntilEvening'),
          phase: 2,
          statusText: i18n.t('cycleDay.fertilityStatus.periOvuUntilEvening', {
            rule: i18n.t('cycleDay.fertilityStatus.temperatureShift', {
              count: status.temperatureShift.rule,
            }),
          }),
        }
      }
      return {
        status: i18n.t('cycleDay.fertilityStatus.fertile'),
        phase: 2,
        statusText: i18n.t('cycleDay.fertilityStatus.periOvu'),
      }
    },
    postOvulatory: (_, postStatus) => {
      return {
        status: i18n.t('cycleDay.fertilityStatus.infertile'),
        phase: 3,
        statusText: i18n.t('cycleDay.fertilityStatus.postOvu', {
          rule: i18n.t('cycleDay.fertilityStatus.temperatureShift', {
            count: postStatus.temperatureShift.rule,
          }),
        }),
      }
    },
  }

  return mapping[phaseNameForDay](dateString, status)
}

// ── 格式化结果的按版本缓存 ──────────────────────────────────────────────
// 一次渲染里 sympto 会被调好几次（首页一次、图表每个周期一次），而每次调用都要把
// 「当前周期 + 上一周期 + 全部更早周期」的每一天 JSON 深拷贝一遍。三年数据大约
// 上千天，一次渲染就是上千次 parse/stringify，纯属重复劳动。
// 格式化结果只由库里的数据决定，所以按 dbVersion 缓存：写库时版本 +1，缓存整体失效。
// 拿不到版本号（测试环境没有 db 模块）时不缓存，保持原来「每次重算」的行为。
let formattedCycles = new Map()
let formattedCyclesVersion = -1

function getDbVersionOrNull() {
  try {
    const db = require('../db')
    if (typeof db.getDbVersion !== 'function') return null
    return db.getDbVersion()
  } catch {
    return null
  }
}

// 一个周期用「长度 + 第一天 + 最后一天」就能唯一定位：
// 同一天只能是同一个周期的同一天，版本号再兜住「数据被改写」的情况
function cycleCacheKey(cycle) {
  return `${cycle.length}|${cycle[0].date}|${cycle[cycle.length - 1].date}`
}

function formatCycleForSympto(cycle) {
  const version = getDbVersionOrNull()
  if (version === null) return formatCycleForSymptoUncached(cycle)

  if (version !== formattedCyclesVersion) {
    formattedCycles = new Map()
    formattedCyclesVersion = version
  }

  const key = cycleCacheKey(cycle)
  const cached = formattedCycles.get(key)
  if (cached) return cached

  const formatted = formatCycleForSymptoUncached(cycle)
  formattedCycles.set(key, formatted)
  return formatted
}

function formatCycleForSymptoUncached(cycle) {
  const formatted = cycle.reduce((acc, oldDay) => {
    // deep clone
    const day = JSON.parse(JSON.stringify(oldDay))
    // remove excluded symptoms
    const excludedSymptoms = ['bleeding', 'temperature', 'mucus', 'cervix']
    excludedSymptoms.forEach((symptomName) => {
      if (day[symptomName] && day[symptomName].exclude) {
        delete day[symptomName]
      }
    })
    // remove days with incomplete cervix values
    if (hasIncompleteCervixValue(day)) {
      delete day.cervix
    }
    // remove days with incomplete mucus value (because nfp-mucus returns null when that's the case)
    if (day.mucus && day.mucus.value === null) {
      delete day.mucus
    }
    // change format
    const symptomsToFormat = ['bleeding', 'temperature', 'mucus']
    symptomsToFormat.forEach((symptomName) => {
      if (day[symptomName]) {
        day[symptomName] = day[symptomName].value
      }
    })
    acc.push(day)
    return acc
  }, [])
  // we get earliest last, but sympto wants earliest first
  formatted.reverse()
  return formatted
}

function hasIncompleteCervixValue(day) {
  return (
    day.cervix &&
    (typeof day.cervix.opening !== 'number' ||
      typeof day.cervix.firmness !== 'number')
  )
}
