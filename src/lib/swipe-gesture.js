// 横滑手势的判定规则，全部收在这一个纯函数里：
// 手势层只负责「要不要接管」，判断逻辑不放组件里，方便单测。

// 从左边缘这么多像素内起手算「边缘滑动」
export const EDGE_WIDTH = 24
// 起手要划出这么远才认（太短会与点击冲突）
export const MIN_DRAG = 18
// 水平位移必须是垂直的这么多倍，才认为是横滑而不是在滚列表
export const HORIZONTAL_RATIO = 1.6
// 松手时判定成功的位移比例 / 速度（每秒像素）
export const COMMIT_RATIO = 0.25
export const COMMIT_VELOCITY = 0.4

export const SWIPE_MODES = ['crossAxis', 'edge', 'off']

export function isSwipeMode(value) {
  return SWIPE_MODES.includes(value)
}

// 返回 'back' | 'prevTab' | 'nextTab' | null
//
// 优先级：先「返回上一页」，再「切上一个 tab」，最后「切下一个 tab」。
// 这样从日历点进某天详情时，右滑回的是日历，而不是跳到上一个 tab。
export function resolveSwipeIntent({
  dx = 0,
  dy = 0,
  x0 = 0,
  width = 0,
  mode = 'crossAxis',
  swipeBack = true,
  canGoBack = false,
  canSwitchTab = false,
} = {}) {
  if (!isSwipeMode(mode)) return null
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null
  if (mode === 'off' && !swipeBack) return null

  const minDrag = Math.max(8, Math.min(MIN_DRAG, width * 0.03))
  if (Math.abs(dx) < minDrag) return null
  if (Math.abs(dx) < Math.abs(dy) * HORIZONTAL_RATIO) return null

  // 贴着左边缘起手，就当作「只想返回」，不会误切 tab
  const fromEdge = x0 <= EDGE_WIDTH
  const tabGestureAllowed = mode !== 'off' && (mode === 'crossAxis' || fromEdge)

  if (dx > 0) {
    if (canGoBack && (swipeBack || fromEdge)) return 'back'
    if (canSwitchTab && tabGestureAllowed) return 'prevTab'
    return null
  }

  if (canSwitchTab && tabGestureAllowed) return 'nextTab'
  return null
}

// 松手时够不够格触发
export function shouldCommitSwipe({ dx = 0, vx = 0, width = 0 } = {}) {
  if (!width) return false
  if (Math.abs(dx) >= width * COMMIT_RATIO) return true
  return Math.abs(vx) >= COMMIT_VELOCITY
}

// 底栏 5 个 tab 的顺序，用来算左右滑切到哪一个
export function adjacentTab(tabs = [], current, direction) {
  const index = tabs.indexOf(current)
  if (index < 0) return null
  const next = direction === 'nextTab' ? index + 1 : index - 1
  if (next < 0 || next >= tabs.length) return null
  return tabs[next]
}
