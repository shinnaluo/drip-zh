package com.drip.blur

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.RenderEffect
import android.graphics.RenderNode
import android.graphics.Shader
import android.os.Build
import android.view.View
import android.view.ViewGroup
import kotlin.math.max

/**
 * 表面模糊：把「自己背后那块界面」拍一张缩小快照，再放大画回来，
 * Android 12+ 额外叠一层 RenderEffect 高斯模糊。
 *
 * 为什么不用 RenderScript：Android 12 起已废弃，AGP 新版直接编不过。
 * 代价是快照是异步刷的（默认 320ms 一次），对顶栏/底栏这种静态表面够用。
 */
class BlurSurfaceView(context: Context) : View(context) {

  var blurRadius: Float = 18f
    set(value) {
      field = value
      invalidate()
    }

  var downsample: Float = 6f
    set(value) {
      field = value
      capture()
    }

  var cornerRadius: Float = 0f
    set(value) {
      field = value
      invalidate()
    }

  var fallbackColor: Int = 0
    set(value) {
      field = value
      invalidate()
    }

  var captureInterval: Int = 320
    set(value) {
      field = value
    }

  private var snapshot: Bitmap? = null
  private var snapshotScale: Float = 1f
  private var offsetX: Float = 0f
  private var offsetY: Float = 0f
  private val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG)
  private val clipPath = Path()
  private val srcRect = Rect()
  private val dstRect = RectF()
  private var attached = false

  private val captureTask = object : Runnable {
    override fun run() {
      if (!attached) return
      capture()
      postDelayed(this, captureInterval.coerceAtLeast(120).toLong())
    }
  }

  init {
    setWillNotDraw(false)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    attached = true
    post(captureTask)
  }

  override fun onDetachedFromWindow() {
    attached = false
    removeCallbacks(captureTask)
    snapshot?.recycle()
    snapshot = null
    super.onDetachedFromWindow()
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    if (w > 0 && h > 0) capture()
  }

  private fun capture() {
    if (width <= 0 || height <= 0) return
    val root = rootView as? ViewGroup ?: return
    if (root.width <= 0 || root.height <= 0) return
    val scale = 1f / downsample.coerceIn(1f, 16f)
    val bitmapWidth = max(1, (root.width * scale).toInt())
    val bitmapHeight = max(1, (root.height * scale).toInt())
    val bitmap = try {
      Bitmap.createBitmap(bitmapWidth, bitmapHeight, Bitmap.Config.ARGB_8888)
    } catch (t: Throwable) {
      return
    }
    val canvas = Canvas(bitmap)
    canvas.scale(scale, scale)
    // 先把自己藏起来：快照里才不会拍到上一帧的自己
    visibility = INVISIBLE
    try {
      root.draw(canvas)
    } catch (t: Throwable) {
      // 个别机型在硬件加速层上画整棵树会抛，退成纯色底
      snapshot?.recycle()
      snapshot = null
      return
    } finally {
      visibility = VISIBLE
    }
    val location = IntArray(2)
    val rootLocation = IntArray(2)
    getLocationInWindow(location)
    root.getLocationInWindow(rootLocation)
    snapshot?.recycle()
    snapshot = bitmap
    snapshotScale = scale
    offsetX = (location[0] - rootLocation[0]) * scale
    offsetY = (location[1] - rootLocation[1]) * scale
    invalidate()
  }

  override fun onDraw(canvas: Canvas) {
    val bitmap = snapshot
    if (bitmap == null || bitmap.isRecycled) {
      canvas.drawColor(fallbackColor)
      return
    }
    val left = offsetX.toInt().coerceIn(0, bitmap.width - 1)
    val top = offsetY.toInt().coerceIn(0, bitmap.height - 1)
    val right = (offsetX + width * snapshotScale).toInt().coerceIn(left + 1, bitmap.width)
    val bottom = (offsetY + height * snapshotScale).toInt().coerceIn(top + 1, bitmap.height)
    srcRect.set(left, top, right, bottom)
    dstRect.set(0f, 0f, width.toFloat(), height.toFloat())

    canvas.save()
    if (cornerRadius > 0f) {
      clipPath.reset()
      clipPath.addRoundRect(
        0f,
        0f,
        width.toFloat(),
        height.toFloat(),
        cornerRadius,
        cornerRadius,
        Path.Direction.CW
      )
      canvas.clipPath(clipPath)
    }
    val radius = blurRadius.coerceIn(0f, 60f)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && radius > 0.5f) {
      try {
        val node = RenderNode("dripBlur")
        node.setPosition(0, 0, width, height)
        val recording = node.beginRecording(width, height)
        recording.drawBitmap(bitmap, srcRect, dstRect, paint)
        node.endRecording()
        node.setRenderEffect(
          RenderEffect.createBlurEffect(radius, radius, Shader.TileMode.CLAMP)
        )
        canvas.drawRenderNode(node)
      } catch (t: Throwable) {
        canvas.drawBitmap(bitmap, srcRect, dstRect, paint)
      }
    } else {
      canvas.drawBitmap(bitmap, srcRect, dstRect, paint)
    }
    canvas.restore()
  }
}
