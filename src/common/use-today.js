import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { LocalDate } from '@js-joda/core'

import { msUntilNextMidnight } from './midnight'

// 「今天」不该在应用开一整夜以后还停在昨天。
// 以前首页的「本周期第 N 天」、日历的今天圈、快速记录的「今天 / 昨天」
// 都是渲染时现取一次，跨过零点（或在后台放一夜后切回来）就全停在旧日期上。
// 这里在零点后重新取一次，并且回到前台时再对一次，避免定时器被系统挂起。
export const useToday = () => {
  const [today, setToday] = useState(() => LocalDate.now().toString())

  useEffect(() => {
    let timer

    const sync = () => setToday(LocalDate.now().toString())

    const arm = () => {
      timer = setTimeout(() => {
        sync()
        arm()
      }, msUntilNextMidnight())
    }

    arm()

    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return
      sync()
      clearTimeout(timer)
      arm()
    })

    return () => {
      clearTimeout(timer)
      subscription.remove()
    }
  }, [])

  return today
}

export default useToday
