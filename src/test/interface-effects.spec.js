import fs from 'fs'
import path from 'path'

// 「界面与效果 / 导航」五项的可判定部分：
// 1）缩放档位只能在 80%–110% 之间、按 5% 走；
// 2）横滑判定不会把竖向滚动误判成翻页；
// 3）底栏是真的浮层（否则模糊无从谈起）、页面确实给它让了位；
// 4）模糊的原生实现有版本兜底、codegen 配置和注册都在。
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)

import {
  UI_SCALE_MAX,
  UI_SCALE_MIN,
  UI_SCALE_STEP,
  toBottomBarStyle,
  toPageSwitchGesture,
  toUiScale,
} from '../local-storage'
import {
  adjacentTab,
  resolveSwipeIntent,
  shouldCommitSwipe,
} from '../lib/swipe-gesture'

const read = (relativePath) =>
  fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8')

describe('界面缩放只允许 80%–110%', () => {
  test('越界的值被夹回区间内', () => {
    expect(toUiScale(0.5)).toBe(UI_SCALE_MIN)
    expect(toUiScale(3)).toBe(UI_SCALE_MAX)
    expect(toUiScale('1.05')).toBe(1.05)
  })

  test('非法值回到 100%，且不留浮点尾巴', () => {
    expect(toUiScale(undefined)).toBe(1)
    expect(toUiScale('abc')).toBe(1)
    expect(toUiScale(1.0000001)).toBe(1)
  })

  test('一档 5%，从下限走到上限正好 6 步', () => {
    expect(UI_SCALE_STEP).toBe(0.05)
    let scale = UI_SCALE_MIN
    let steps = 0
    while (scale < UI_SCALE_MAX - 0.001) {
      scale = toUiScale(scale + UI_SCALE_STEP)
      steps += 1
    }
    expect(steps).toBe(6)
  })

  test('两个下拉项的非法值都回默认档', () => {
    expect(toPageSwitchGesture('乱写')).toBe('crossAxis')
    expect(toPageSwitchGesture('off')).toBe('off')
    expect(toBottomBarStyle('没这个')).toBe('solid')
    expect(toBottomBarStyle('glass')).toBe('glass')
  })
})

describe('横滑判定', () => {
  const base = { width: 400, mode: 'crossAxis', swipeBack: true }

  test('右滑且能返回时返回上一页，优先于切 tab', () => {
    expect(
      resolveSwipeIntent({
        ...base,
        dx: 120,
        dy: 5,
        canGoBack: true,
        canSwitchTab: true,
      })
    ).toBe('back')
  })

  test('没有返回栈时右滑去上一个 tab', () => {
    expect(
      resolveSwipeIntent({
        ...base,
        dx: 120,
        dy: 5,
        canGoBack: false,
        canSwitchTab: true,
      })
    ).toBe('prevTab')
  })

  test('左滑只切下一个 tab，绝不触发返回', () => {
    expect(
      resolveSwipeIntent({
        ...base,
        dx: -120,
        dy: 5,
        canGoBack: true,
        canSwitchTab: true,
      })
    ).toBe('nextTab')
    expect(
      resolveSwipeIntent({
        ...base,
        dx: -120,
        dy: 5,
        canGoBack: true,
        canSwitchTab: false,
      })
    ).toBeNull()
  })

  test('竖向为主的滑动（滚列表）一律不认', () => {
    expect(
      resolveSwipeIntent({
        ...base,
        dx: 30,
        dy: 90,
        canGoBack: true,
        canSwitchTab: true,
      })
    ).toBeNull()
  })

  test('位移太短不认，避免和点击打架', () => {
    expect(
      resolveSwipeIntent({
        ...base,
        dx: 6,
        dy: 0,
        canGoBack: true,
        canSwitchTab: true,
      })
    ).toBeNull()
  })

  test('关闭手势且关掉横移返回时，怎么滑都不动', () => {
    expect(
      resolveSwipeIntent({
        ...base,
        mode: 'off',
        swipeBack: false,
        dx: 150,
        dy: 2,
        canGoBack: true,
        canSwitchTab: true,
      })
    ).toBeNull()
  })

  test('「仅左边缘」档：非边缘起手不切 tab，边缘起手才认', () => {
    expect(
      resolveSwipeIntent({
        ...base,
        mode: 'edge',
        swipeBack: false,
        x0: 200,
        dx: 150,
        dy: 2,
        canGoBack: false,
        canSwitchTab: true,
      })
    ).toBeNull()
    expect(
      resolveSwipeIntent({
        ...base,
        mode: 'edge',
        swipeBack: false,
        x0: 4,
        dx: 150,
        dy: 2,
        canGoBack: false,
        canSwitchTab: true,
      })
    ).toBe('prevTab')
  })

  test('松手判定：够位移或够快才算数', () => {
    expect(shouldCommitSwipe({ dx: 130, vx: 0, width: 400 })).toBe(true)
    expect(shouldCommitSwipe({ dx: 20, vx: 0, width: 400 })).toBe(false)
    expect(shouldCommitSwipe({ dx: 20, vx: 0.9, width: 400 })).toBe(true)
    expect(shouldCommitSwipe({ dx: 20, vx: 0.9, width: 0 })).toBe(false)
  })

  test('相邻 tab 不会绕回另一头', () => {
    const tabs = ['Home', 'Calendar', 'Chart', 'Stats', 'SettingsMenu']
    expect(adjacentTab(tabs, 'Home', 'nextTab')).toBe('Calendar')
    expect(adjacentTab(tabs, 'Home', 'prevTab')).toBeNull()
    expect(adjacentTab(tabs, 'SettingsMenu', 'nextTab')).toBeNull()
    expect(adjacentTab(tabs, 'NotAPage', 'nextTab')).toBeNull()
  })
})

describe('底栏是浮层，页面给它让位', () => {
  test('底栏用绝对定位，不再挤占页面高度', () => {
    const source = read('components/menu/index.js')
    expect(source).toContain("position: 'absolute'")
    expect(source).toContain('bottom: 0')
  })

  test('三个滚动页面都让出了底栏高度', () => {
    expect(read('components/common/app-page.tsx')).toContain(
      'paddingBottom: BOTTOM_BAR_INSET'
    )
    expect(read('components/home.js')).toContain(
      'paddingBottom: Spacing.large + BOTTOM_BAR_INSET'
    )
    expect(read('components/stats/index.js')).toContain(
      'paddingBottom: BOTTOM_BAR_INSET'
    )
  })

  test('让位高度装得下胶囊本体加安全区', () => {
    const source = read('components/common/bottom-bar-inset.js')
    const match = /BOTTOM_BAR_INSET = (\d+)/.exec(source)
    expect(match).not.toBeNull()
    // 胶囊本体（图标 24 + 标签 11 + 内边距）约 66，安全区最长 12
    expect(Number(match[1])).toBeGreaterThanOrEqual(80)
  })
})

describe('模糊有原生实现和兜底', () => {
  test('非 Android 平台退成半透明底，不渲染原生组件', () => {
    const source = read('components/common/blur-surface.js')
    expect(source).toContain("Platform.OS !== 'android'")
  })

  test('原生侧按 API 31 分档：能用 RenderEffect 才用', () => {
    const source = fs.readFileSync(
      path.join(
        __dirname,
        '../../android/app/src/main/java/com/drip/blur/BlurSurfaceView.kt'
      ),
      'utf8'
    )
    expect(source).toContain('Build.VERSION_CODES.S')
    expect(source).toContain('RenderEffect.createBlurEffect')
    // 拿不到快照时必须先铺 fallbackColor，不能留透明洞
    expect(source).toContain('canvas.drawColor(fallbackColor)')
  })

  test('codegen 配置、spec 文件与包注册三者对齐', () => {
    const pkg = JSON.parse(read('../package.json'))
    expect(pkg.codegenConfig).toEqual({
      name: 'DripBlurSpec',
      type: 'components',
      jsSrcsDir: 'src/components/native',
      android: { javaPackageName: 'com.drip.blur' },
    })
    const spec = read('components/native/BlurSurfaceNativeComponent.ts')
    expect(spec).toContain(
      "codegenNativeComponent<BlurSurfaceProps>(\n  'BlurSurface'\n)"
    )
    const mainApplication = fs.readFileSync(
      path.join(
        __dirname,
        '../../android/app/src/main/java/com/drip/MainApplication.kt'
      ),
      'utf8'
    )
    expect(mainApplication).toContain('add(DripBlurPackage())')
  })
})

describe('底部手势条（小白条）是沉浸的', () => {
  const stylesXml = () =>
    fs.readFileSync(
      path.join(__dirname, '../../android/app/src/main/res/values/styles.xml'),
      'utf8'
    )

  test('导航条透明且不加强制对比条', () => {
    const xml = stylesXml()
    expect(xml).toContain(
      '<item name="android:navigationBarColor">@android:color/transparent</item>'
    )
    expect(xml).toContain(
      '<item name="android:enforceNavigationBarContrast">false</item>'
    )
  })

  test('导航条图标颜色不写死，交给运行时跟随主题', () => {
    // 写死 windowLightNavigationBar=true 时，深色主题下白条和按钮全黑，等于没沉浸
    expect(stylesXml()).not.toContain('windowLightNavigationBar')
    const source = read('components/common/app-status-bar.js')
    expect(source).toContain("statusBar: 'auto'")
    expect(source).toContain("navigationBar: 'auto'")
  })

  test('根容器底部不留安全区：内容要滚到手势条底下', () => {
    expect(read('components/app-wrapper.js')).toContain(
      "isMenuShown ? [] : ['bottom']"
    )
  })
})
