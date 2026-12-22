import type { HostComponent, ViewProps } from 'react-native'
import type {
  Float,
  Int32,
  WithDefault,
} from 'react-native/Libraries/Types/CodegenTypes'
import { codegenNativeComponent } from 'react-native'

// 顶栏 / 底栏的表面模糊。
// Android 12+ 在原生侧对自己的矩形区域做一次快照 + RenderEffect 高斯模糊，
// 老系统画 fallbackColor（半透明底），不报错、不空白。
export interface BlurSurfaceProps extends ViewProps {
  blurRadius?: WithDefault<Float, 18>
  downsample?: WithDefault<Float, 6>
  cornerRadius?: WithDefault<Float, 0>
  fallbackColor?: WithDefault<Int32, 0>
  captureInterval?: WithDefault<Int32, 320>
}

export default codegenNativeComponent<BlurSurfaceProps>(
  'BlurSurface'
) as HostComponent<BlurSurfaceProps>
