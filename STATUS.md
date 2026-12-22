# CI 构建状态

- 结果: failure
- 时间: 2026-12-22 08:28:47 UTC
- 提交: 61e259ef0a4ada188fc3870e9482911081367171

## 日志尾部
```
/home/runner/work/drip-zh/drip-zh/drip/android/app/src/release/AndroidManifest.xml:13:5-100 Warning:
	uses-permission#android.permission.READ_EXTERNAL_STORAGE was tagged at AndroidManifest.xml:13 to remove other declarations but no other declaration present

> Task :app:processReleaseManifest
> Task :app:processReleaseManifestForPackage
note: generating mipmap/ic_launcher_round with config "anydpi-v26" for round icon compatibility.

> Task :app:processReleaseResources
> Task :dr.pogodin_react-native-fs:bundleLibCompileToJarRelease
> Task :react-native-async-storage_async-storage:bundleLibCompileToJarRelease
> Task :react-native-community_datetimepicker:bundleLibCompileToJarRelease
> Task :react-native-documents_picker:bundleLibCompileToJarRelease
> Task :react-native-edge-to-edge:bundleLibCompileToJarRelease
> Task :react-native-notify-kit:bundleLibCompileToJarRelease
> Task :react-native-safe-area-context:bundleLibCompileToJarRelease
> Task :react-native-share:bundleLibCompileToJarRelease
> Task :react-native-svg:bundleLibCompileToJarRelease
> Task :react-native-vector-icons_entypo:bundleLibCompileToJarRelease
> Task :react-native-vector-icons_fontello:bundleLibCompileToJarRelease
> Task :react-native-vector-icons_icomoon:bundleLibCompileToJarRelease
> Task :realm:bundleLibCompileToJarRelease

> Task :app:compileReleaseKotlin FAILED
e: file:///home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/java/com/drip/blur/BlurSurfaceViewManager.kt:8:40 Unresolved reference 'BlurSurfaceViewManagerDelegate'.
e: file:///home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/java/com/drip/blur/BlurSurfaceViewManager.kt:9:40 Unresolved reference 'BlurSurfaceViewManagerInterface'.
e: file:///home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/java/com/drip/blur/BlurSurfaceViewManager.kt:13:3 Unresolved reference 'BlurSurfaceViewManagerInterface'.
e: file:///home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/java/com/drip/blur/BlurSurfaceViewManager.kt:15:25 Unresolved reference 'BlurSurfaceViewManagerDelegate'.
e: file:///home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/java/com/drip/blur/BlurSurfaceViewManager.kt:16:5 Unresolved reference 'BlurSurfaceViewManagerDelegate'.
e: file:///home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/java/com/drip/blur/BlurSurfaceViewManager.kt:26:3 'setBlurRadius' overrides nothing.
e: file:///home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/java/com/drip/blur/BlurSurfaceViewManager.kt:31:3 'setDownsample' overrides nothing.
e: file:///home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/java/com/drip/blur/BlurSurfaceViewManager.kt:36:3 'setCornerRadius' overrides nothing.
e: file:///home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/java/com/drip/blur/BlurSurfaceViewManager.kt:41:3 'setFallbackColor' overrides nothing.
e: file:///home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/java/com/drip/blur/BlurSurfaceViewManager.kt:46:3 'setCaptureInterval' overrides nothing.
WARNING: The following problems were found when resolving the SDK location:
Where: sdk.dir property in local.properties file. Problem: Directory does not exist


[Incubating] Problems report is available at: file:///home/runner/work/drip-zh/drip-zh/drip/android/build/reports/problems/problems-report.html

FAILURE: Build failed with an exception.

* What went wrong:
Execution failed for task ':app:compileReleaseKotlin'.
> A failure occurred while executing org.jetbrains.kotlin.compilerRunner.GradleCompilerRunnerWithWorkers$GradleKotlinCompilerWorkAction
   > Compilation error. See log for more details

* Try:
> Run with --stacktrace option to get the stack trace.
> Run with --info or --debug option to get more log output.
> Run with --scan to generate a Build Scan (Powered by Develocity).
> Get more help at https://help.gradle.org.

Deprecated Gradle features were used in this build, making it incompatible with Gradle 10.

You can use '--warning-mode all' to show the individual deprecation warnings and determine if they come from your own scripts or plugins.

For more on this, please refer to https://docs.gradle.org/9.0.0/userguide/command_line_interface.html#sec:command_line_warnings in the Gradle documentation.

BUILD FAILED in 11m 17s
287 actionable tasks: 287 executed
```
