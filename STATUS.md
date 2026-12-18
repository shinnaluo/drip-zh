# CI 构建状态

- 结果: success
- 时间: 2026-12-18 01:58:31 UTC
- 提交: 41fd008cf021ca583081d8f828dbe107b1cd4e4a

## 日志尾部
```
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

BUILD SUCCESSFUL in 11m 42s
609 actionable tasks: 609 executed
Consider enabling configuration cache to speed up this build: https://docs.gradle.org/9.0.0/userguide/configuration_cache_enabling.html
total 14M
-rw-r--r-- 1 runner runner  14M Dec 18 01:58 app-release.apk
drwxr-xr-x 4 runner runner 4.0K Dec 18 01:58 baselineProfiles
-rw-r--r-- 1 runner runner  709 Dec 18 01:58 output-metadata.json
Signer #1 certificate DN: CN=drip zh, OU=personal, O=personal, L=Taizhou, ST=Zhejiang, C=CN
Signer #1 certificate SHA-256 digest: 20d35299923fd47640d17b2ee7660c824b963c7e384b249ce1c94cad9d1a3969
Signer #1 certificate SHA-1 digest: c17379d163a4b3b0a72c872f84201785330f279c
Signer #1 certificate MD5 digest: a26bf898de56e88ec93b2ded14bb1bf2
package: name='com.drip.zh' versionCode='90' versionName='1.2611.58.zh' platformBuildVersionName='16' platformBuildVersionCode='36' compileSdkVersion='36' compileSdkVersionCodename='16'
application-label:'例假管家'
launchable-activity: name='com.drip.MainActivity'  label='例假管家' icon=''
native-code: 'arm64-v8a'
14M	drip/android/app/build/outputs/apk/release/app-release.apk
https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.58.zh
title:	例假管家 1.2611.58.zh
tag:	v1.2611.58.zh
draft:	false
prerelease:	false
immutable:	false
author:	github-actions[bot]
created:	2026-12-18T01:45:04Z
published:	2026-12-18T01:58:31Z
url:	https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.58.zh
asset:	drip-zh-1.2611.58.zh.apk
--
- 修复：怀孕模式下日历仍画着「可能范围」虚线圈和最可能日，图例还写着预测，与首页「孕期不显示月经」自相矛盾；孕期日历不再画预测、图例同步收起两项
- 修复：怀孕模式下图表仍给易孕窗口涂淡红底、画 3 over 6 覆盖线，暗示「这几天可能受孕」；孕期两者一并隐藏
- 修复：在「记录项目」里关掉体温后，每天仍会收到「该记录你的晨起体温了」；现在提醒跟随记录开关，关掉即撤、重新开启自动恢复
- 优化：提醒页在体温记录关闭时说明提醒为什么暂停
- 优化：日历格子改用稳定的 onPress 回调，翻月时不再为 42 个格子重造闭包
- 测试：新增 2 条体温提醒与记录开关的联动用例，34 套件 220 用例全绿
```
