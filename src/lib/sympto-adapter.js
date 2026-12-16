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

function formatCycleForSympto(cycle) {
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
