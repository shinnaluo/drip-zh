package com.drip.blur

import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManagerDelegate

// codegen 按 components 生成的是 <Name>ManagerInterface / <Name>ManagerDelegate
// （不是 ViewManager…），并且落在 codegenConfig 指定的 javaPackageName 里，
// 所以同包引用、不需要 import。
@ReactModule(name = BlurSurfaceViewManager.REACT_CLASS)
class BlurSurfaceViewManager : SimpleViewManager<BlurSurfaceView>(),
  BlurSurfaceManagerInterface<BlurSurfaceView> {

  private val delegate: BlurSurfaceManagerDelegate<BlurSurfaceView, BlurSurfaceViewManager> =
    BlurSurfaceManagerDelegate(this)

  override fun getDelegate(): ViewManagerDelegate<BlurSurfaceView> = delegate

  override fun getName(): String = REACT_CLASS

  override fun createViewInstance(context: ThemedReactContext): BlurSurfaceView =
    BlurSurfaceView(context)

  override fun setBlurRadius(view: BlurSurfaceView, value: Float) {
    view.blurRadius = value
  }

  override fun setDownsample(view: BlurSurfaceView, value: Float) {
    view.downsample = value
  }

  override fun setCornerRadius(view: BlurSurfaceView, value: Float) {
    view.cornerRadius = value
  }

  override fun setFallbackColor(view: BlurSurfaceView, value: Int) {
    view.fallbackColor = value
  }

  override fun setCaptureInterval(view: BlurSurfaceView, value: Int) {
    view.captureInterval = value
  }

  companion object {
    const val REACT_CLASS = "BlurSurface"
  }
}
