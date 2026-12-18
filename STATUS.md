# CI 构建状态

- 结果: success
- 时间: 2026-12-18 02:25:08 UTC
- 提交: 17702ef29b233db8d5a017abeab135426d40a57d

## 日志尾部
```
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

BUILD SUCCESSFUL in 14m 31s
609 actionable tasks: 609 executed
Consider enabling configuration cache to speed up this build: https://docs.gradle.org/9.0.0/userguide/configuration_cache_enabling.html
total 14M
-rw-r--r-- 1 runner runner  14M Dec 18 02:24 app-release.apk
drwxr-xr-x 4 runner runner 4.0K Dec 18 02:24 baselineProfiles
-rw-r--r-- 1 runner runner  709 Dec 18 02:24 output-metadata.json
Signer #1 certificate DN: CN=drip zh, OU=personal, O=personal, L=Taizhou, ST=Zhejiang, C=CN
Signer #1 certificate SHA-256 digest: 20d35299923fd47640d17b2ee7660c824b963c7e384b249ce1c94cad9d1a3969
Signer #1 certificate SHA-1 digest: c17379d163a4b3b0a72c872f84201785330f279c
Signer #1 certificate MD5 digest: a26bf898de56e88ec93b2ded14bb1bf2
package: name='com.drip.zh' versionCode='91' versionName='1.2611.59.zh' platformBuildVersionName='16' platformBuildVersionCode='36' compileSdkVersion='36' compileSdkVersionCodename='16'
application-label:'例假管家'
launchable-activity: name='com.drip.MainActivity'  label='例假管家' icon=''
native-code: 'arm64-v8a'
14M	drip/android/app/build/outputs/apk/release/app-release.apk
https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.59.zh
title:	例假管家 1.2611.59.zh
tag:	v1.2611.59.zh
draft:	false
prerelease:	false
immutable:	false
author:	github-actions[bot]
created:	2026-12-18T02:08:35Z
published:	2026-12-18T02:25:07Z
url:	https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.59.zh
asset:	drip-zh-1.2611.59.zh.apk
--
- 修复：所有「立刻撤掉提醒」的操作（孕期、关周期预测、关提醒开关、关体温记录）在真机上其实都没撤掉——之前只清通知栏，已排进系统闹钟的下一次仍会弹；现在定时提醒走触发器接口取消
- 修复：清空数据后旧经期提醒仍排着，第二天早上还会收到「预计 X 月 X 日来月经」，而库里一条记录都没有；清空后立即重排提醒
- 修复：导入 CSV 后提醒不重排，通知说的日期与首页按新数据算的对不上；导入后立即重排
- 修复：备份页说明固定写「最多保留 3 份」，上限调到 5/10 份后同屏两个数字打架；说明改为跟随上限
- 测试：取消提醒的用例改为同时校验触发器与通知栏两条路径，34 套件 220 用例全绿
```
