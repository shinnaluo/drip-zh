# CI 构建状态

- 结果: success
- 时间: 2026-12-18 01:05:15 UTC
- 提交: 28421b9a547558b9ca7a239820b81752814d242d

## 日志尾部
```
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

BUILD SUCCESSFUL in 15m 36s
609 actionable tasks: 609 executed
Consider enabling configuration cache to speed up this build: https://docs.gradle.org/9.0.0/userguide/configuration_cache_enabling.html
total 14M
-rw-r--r-- 1 runner runner  14M Dec 18 01:04 app-release.apk
drwxr-xr-x 4 runner runner 4.0K Dec 18 01:04 baselineProfiles
-rw-r--r-- 1 runner runner  709 Dec 18 01:04 output-metadata.json
Signer #1 certificate DN: CN=drip zh, OU=personal, O=personal, L=Taizhou, ST=Zhejiang, C=CN
Signer #1 certificate SHA-256 digest: 20d35299923fd47640d17b2ee7660c824b963c7e384b249ce1c94cad9d1a3969
Signer #1 certificate SHA-1 digest: c17379d163a4b3b0a72c872f84201785330f279c
Signer #1 certificate MD5 digest: a26bf898de56e88ec93b2ded14bb1bf2
package: name='com.drip.zh' versionCode='88' versionName='1.2611.56.zh' platformBuildVersionName='16' platformBuildVersionCode='36' compileSdkVersion='36' compileSdkVersionCodename='16'
application-label:'例假管家'
launchable-activity: name='com.drip.MainActivity'  label='例假管家' icon=''
native-code: 'arm64-v8a'
14M	drip/android/app/build/outputs/apk/release/app-release.apk
https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.56.zh
title:	例假管家 1.2611.56.zh
tag:	v1.2611.56.zh
draft:	false
prerelease:	false
immutable:	false
author:	github-actions[bot]
created:	2026-12-18T00:47:40Z
published:	2026-12-18T01:05:14Z
url:	https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.56.zh
asset:	drip-zh-1.2611.56.zh.apk
--
- 修复：怀孕模式下不再收到「下次月经预计…」提醒，切到怀孕时已排的提醒也会立刻撤掉（之前首页收起了月经信息，通知还在一路报）
- 修复：设置页的十个记录开关、使用模式按钮补上无障碍角色与「已选中」状态，读屏不再只念一个词
- 修复：图表每根柱子补无障碍标签，读屏能念出「几月几日、周期第几天」，不再是一排无名按钮
- 修复：分段卡片传了 last 却没有效果，每页末尾都多留一段空白
- 优化：外观设置改用和「使用模式」同一个分段组件，边框、内边距、选中态统一
- 新增：备注搜索结果超过 50 条时可以「显示更多」，不用再靠缩小关键词硬找
- 新增：提醒页在孕期会说明经期提醒为什么暂停
- 测试：新增 2 条孕期-提醒联动用例，单测 34 个套件 / 218 个用例全绿
```
