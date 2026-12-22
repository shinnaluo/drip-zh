import { useEffect, useState } from 'react'

// 订阅 obv 的 observable，让组件跟着设置变化重渲染。
// obv 的 listener 订阅时会立刻收到当前值，所以不需要额外初始化。
export default function useObservable(observable, fallback) {
  const [value, setValue] = useState(
    observable && observable.value !== null ? observable.value : fallback
  )

  useEffect(() => {
    if (!observable) return undefined
    const unsubscribe = observable((next) => setValue(next))
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  }, [observable])

  return value
}
