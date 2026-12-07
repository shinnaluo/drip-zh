# CI 构建状态

- 结果: success
- 时间: 2026-12-07 09:09:06 UTC
- 提交: 19e461560f18de461b63187281848ce7e429529d

## 日志尾部
```
> Task :react-native-vector-icons_entypo:assembleRelease
> Task :react-native-vector-icons_fontello:bundleReleaseAar
> Task :react-native-vector-icons_fontello:mapReleaseSourceSetPaths
> Task :react-native-vector-icons_fontello:mergeReleaseResources
> Task :react-native-vector-icons_fontello:verifyReleaseResources
> Task :react-native-vector-icons_fontello:assembleRelease
> Task :react-native-vector-icons_icomoon:bundleReleaseAar
> Task :react-native-vector-icons_icomoon:mapReleaseSourceSetPaths
> Task :react-native-vector-icons_icomoon:mergeReleaseResources
> Task :react-native-vector-icons_icomoon:verifyReleaseResources
> Task :react-native-vector-icons_icomoon:assembleRelease
> Task :realm:bundleReleaseAar
> Task :realm:mapReleaseSourceSetPaths
> Task :realm:mergeReleaseResources
> Task :realm:verifyReleaseResources
> Task :realm:assembleRelease
WARNING: The following problems were found when resolving the SDK location:
Where: sdk.dir property in local.properties file. Problem: Directory does not exist


[Incubating] Problems report is available at: file:///home/runner/work/drip-zh/drip-zh/drip/android/build/reports/problems/problems-report.html

Deprecated Gradle features were used in this build, making it incompatible with Gradle 10.

You can use '--warning-mode all' to show the individual deprecation warnings and determine if they come from your own scripts or plugins.

For more on this, please refer to https://docs.gradle.org/9.0.0/userguide/command_line_interface.html#sec:command_line_warnings in the Gradle documentation.

BUILD SUCCESSFUL in 16m 21s
666 actionable tasks: 666 executed
Consider enabling configuration cache to speed up this build: https://docs.gradle.org/9.0.0/userguide/configuration_cache_enabling.html
total 33M
-rw-r--r-- 1 runner runner  33M Dec  7 09:08 app-release.apk
drwxr-xr-x 4 runner runner 4.0K Dec  7 09:08 baselineProfiles
-rw-r--r-- 1 runner runner  709 Dec  7 09:08 output-metadata.json
Signer #1 certificate DN: CN=drip zh, OU=personal, O=personal, L=Taizhou, ST=Zhejiang, C=CN
Signer #1 certificate SHA-256 digest: 20d35299923fd47640d17b2ee7660c824b963c7e384b249ce1c94cad9d1a3969
Signer #1 certificate SHA-1 digest: c17379d163a4b3b0a72c872f84201785330f279c
Signer #1 certificate MD5 digest: a26bf898de56e88ec93b2ded14bb1bf2
package: name='com.drip.zh' versionCode='65' versionName='1.2611.33.zh' platformBuildVersionName='16' platformBuildVersionCode='36' compileSdkVersion='36' compileSdkVersionCodename='16'
application-label:'例假管家'
launchable-activity: name='com.drip.MainActivity'  label='例假管家' icon=''
native-code: 'arm64-v8a'
33M	drip/android/app/build/outputs/apk/release/app-release.apk
https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.33.zh
title:	例假管家 1.2611.33.zh
tag:	v1.2611.33.zh
draft:	false
prerelease:	false
immutable:	false
author:	github-actions[bot]
created:	2026-12-07T08:47:14Z
published:	2026-12-07T09:09:05Z
url:	https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.33.zh
asset:	-1.2611.33.zh.apk
--
- 底部菜单改为悬浮胶囊样式，当前页高亮
- 新增深色模式：设置 → 外观，可跟随系统 / 浅色 / 深色
- 深色配色覆盖首页、日历、图表、症状记录等全部页面
- 仅 arm64-v8a，HyperOS 4 直装
```
