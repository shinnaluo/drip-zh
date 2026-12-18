// 纯函数：距离下一个本地零点还有多少毫秒。
// 多给 50ms，避免定时器在 23:59:59.999 提前触发、拿到的还是昨天。
// 单独成文件是因为测试要能直接 import，碰 React Native 的模块会拉原生依赖。
export const msUntilNextMidnight = (now = new Date()) => {
  const next = new Date(now.getTime())
  next.setHours(24, 0, 0, 50)

  return next.getTime() - now.getTime()
}
