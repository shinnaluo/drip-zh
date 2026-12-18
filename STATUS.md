# CI 构建状态

- 结果: failure
- 时间: 2026-12-18 10:54:28 UTC
- 提交: e763b1f73517251661e3adb08e45c1f93e7181af

## 日志尾部
```
Setting the namespace via the package attribute in the source AndroidManifest.xml is no longer supported, and the value is ignored.
Recommendation: remove package="cl.json" from the source AndroidManifest.xml: /home/runner/work/drip-zh/drip-zh/drip/node_modules/react-native-share/android/src/main/AndroidManifest.xml.

> Task :react-native-svg:extractDeepLinksRelease
> Task :react-native-svg:processReleaseManifest
> Task :react-native-vector-icons_entypo:extractDeepLinksRelease
> Task :react-native-vector-icons_entypo:processReleaseManifest
> Task :react-native-vector-icons_fontello:extractDeepLinksRelease
> Task :react-native-vector-icons_fontello:processReleaseManifest
> Task :react-native-vector-icons_icomoon:extractDeepLinksRelease
> Task :react-native-vector-icons_icomoon:processReleaseManifest
> Task :realm:extractDeepLinksRelease
> Task :realm:processReleaseManifest

> Task :app:processReleaseMainManifest
/home/runner/work/drip-zh/drip-zh/drip/android/app/src/release/AndroidManifest.xml:13:5-100 Warning:
	uses-permission#android.permission.READ_EXTERNAL_STORAGE was tagged at AndroidManifest.xml:13 to remove other declarations but no other declaration present

> Task :app:processReleaseManifest
> Task :app:processReleaseManifestForPackage
> Task :app:processReleaseResources FAILED
WARNING: The following problems were found when resolving the SDK location:
Where: sdk.dir property in local.properties file. Problem: Directory does not exist


[Incubating] Problems report is available at: file:///home/runner/work/drip-zh/drip-zh/drip/android/build/reports/problems/problems-report.html

FAILURE: Build failed with an exception.

* What went wrong:
Execution failed for task ':app:processReleaseResources'.
> A failure occurred while executing com.android.build.gradle.internal.res.LinkApplicationAndroidResourcesTask$TaskAction
   > Android resource linking failed
     ERROR: /home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/res/xml/shortcuts.xml:10: AAPT: error: '记录今天的体温' is incompatible with attribute shortcutLongLabel (attr) reference.
         
     ERROR: /home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/res/xml/shortcuts.xml:10: AAPT: error: '记体温' is incompatible with attribute shortcutShortLabel (attr) reference.
         
     ERROR: /home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/res/xml/shortcuts.xml:23: AAPT: error: '记录月经开始' is incompatible with attribute shortcutLongLabel (attr) reference.
         
     ERROR: /home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/res/xml/shortcuts.xml:23: AAPT: error: '来月经了' is incompatible with attribute shortcutShortLabel (attr) reference.
         
     ERROR: /home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/res/xml/shortcuts.xml:36: AAPT: error: '查看今日概览' is incompatible with attribute shortcutLongLabel (attr) reference.
         
     ERROR: /home/runner/work/drip-zh/drip-zh/drip/android/app/src/main/res/xml/shortcuts.xml:36: AAPT: error: '今日概览' is incompatible with attribute shortcutShortLabel (attr) reference.
         

* Try:
> Run with --stacktrace option to get the stack trace.
> Run with --info or --debug option to get more log output.
> Run with --scan to generate a Build Scan (Powered by Develocity).
> Get more help at https://help.gradle.org.

Deprecated Gradle features were used in this build, making it incompatible with Gradle 10.

You can use '--warning-mode all' to show the individual deprecation warnings and determine if they come from your own scripts or plugins.

For more on this, please refer to https://docs.gradle.org/9.0.0/userguide/command_line_interface.html#sec:command_line_warnings in the Gradle documentation.

BUILD FAILED in 11m 10s
271 actionable tasks: 271 executed
```
