# CI 构建状态

- 结果: success
- 时间: 2026-12-08 01:46:23 UTC
- 提交: 4b4641efdc498804f3e640bc6e47940ea4761d7a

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

BUILD SUCCESSFUL in 12m 17s
666 actionable tasks: 666 executed
Consider enabling configuration cache to speed up this build: https://docs.gradle.org/9.0.0/userguide/configuration_cache_enabling.html
total 33M
-rw-r--r-- 1 runner runner  33M Dec  8 01:45 app-release.apk
drwxr-xr-x 4 runner runner 4.0K Dec  8 01:45 baselineProfiles
-rw-r--r-- 1 runner runner  709 Dec  8 01:45 output-metadata.json
Signer #1 certificate DN: CN=drip zh, OU=personal, O=personal, L=Taizhou, ST=Zhejiang, C=CN
Signer #1 certificate SHA-256 digest: 20d35299923fd47640d17b2ee7660c824b963c7e384b249ce1c94cad9d1a3969
Signer #1 certificate SHA-1 digest: c17379d163a4b3b0a72c872f84201785330f279c
Signer #1 certificate MD5 digest: a26bf898de56e88ec93b2ded14bb1bf2
package: name='com.drip.zh' versionCode='71' versionName='1.2611.39.zh' platformBuildVersionName='16' platformBuildVersionCode='36' compileSdkVersion='36' compileSdkVersionCodename='16'
application-label:'例假管家'
launchable-activity: name='com.drip.MainActivity'  label='例假管家' icon=''
native-code: 'arm64-v8a'
33M	drip/android/app/build/outputs/apk/release/app-release.apk
https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.39.zh
title:	例假管家 1.2611.39.zh
tag:	v1.2611.39.zh
draft:	false
prerelease:	false
immutable:	false
author:	github-actions[bot]
created:	2026-12-08T01:32:27Z
published:	2026-12-08T01:46:22Z
url:	https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.39.zh
asset:	drip-zh-1.2611.39.zh.apk
--
- 导出可直接落盘：新增「保存到本机」，选文件夹即写入，不再只能走分享
- 「导出数据」保留分享方式，两条路并存
- 经期预测改用最近 6 个周期的加权中位数，异常长周期不再拖后预测
- 排卵日与受孕概率同步用加权中位数推算
- 导入前自动备份、深色网格透明度、底栏与页面过渡一并保留
- 仅 arm64-v8a，HyperOS 4 直装
```
