package com.drip.blur

import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManagerDelegate
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.viewmanagers.BlurSurfaceViewManagerDelegate
import com.facebook.react.viewmanagers.BlurSurfaceViewManagerInterface

@ReactModule(name = BlurSurfaceViewManager.REACT_CLASS)
class BlurSurfaceViewManager : SimpleViewManager<BlurSurfaceView>(),
  BlurSurfaceViewManagerInterface<BlurSurfaceView> {

  private val delegate: BlurSurfaceViewManagerDelegate<BlurSurfaceView, BlurSurfaceViewManager> =
    BlurSurfaceViewManagerDelegate(this)

  override fun getDelegate(): ViewManagerDelegate<BlurSurfaceView> = delegate

  override fun getName(): String = REACT_CLASS

  override fun createViewInstance(context: ThemedReactContext): BlurSurfaceView =
    BlurSurfaceView(context)

  @ReactProp(name = "blurRadius", defaultFloat = 18f)
  override fun setBlurRadius(view: BlurSurfaceView, value: Float) {
    view.blurRadius = value
  }

  @ReactProp(name = "downsample", defaultFloat = 6f)
  override fun setDownsample(view: BlurSurfaceView, value: Float) {
    view.downsample = value
  }

  @ReactProp(name = "cornerRadius", defaultFloat = 0f)
  override fun setCornerRadius(view: BlurSurfaceView, value: Float) {
    view.cornerRadius = value
  }

  @ReactProp(name = "fallbackColor", defaultInt = 0)
  override fun setFallbackColor(view: BlurSurfaceView, value: Int) {
    view.fallbackColor = value
  }

  @ReactProp(name = "captureInterval", defaultInt = 320)
  override fun setCaptureInterval(view: BlurSurfaceView, value: Int) {
    view.captureInterval = value
  }

  companion object {
    const val REACT_CLASS = "BlurSurface"
  }
}
