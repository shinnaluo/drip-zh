# CI 构建状态

- 结果: success
- 时间: 2026-12-18 03:02:57 UTC
- 提交: ff25ded44e4897a5aa92fee671f98b6cf72b01d9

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

BUILD SUCCESSFUL in 15m 33s
609 actionable tasks: 609 executed
Consider enabling configuration cache to speed up this build: https://docs.gradle.org/9.0.0/userguide/configuration_cache_enabling.html
total 14M
-rw-r--r-- 1 runner runner  14M Dec 18 03:02 app-release.apk
drwxr-xr-x 4 runner runner 4.0K Dec 18 03:02 baselineProfiles
-rw-r--r-- 1 runner runner  709 Dec 18 03:02 output-metadata.json
Signer #1 certificate DN: CN=drip zh, OU=personal, O=personal, L=Taizhou, ST=Zhejiang, C=CN
Signer #1 certificate SHA-256 digest: 20d35299923fd47640d17b2ee7660c824b963c7e384b249ce1c94cad9d1a3969
Signer #1 certificate SHA-1 digest: c17379d163a4b3b0a72c872f84201785330f279c
Signer #1 certificate MD5 digest: a26bf898de56e88ec93b2ded14bb1bf2
package: name='com.drip.zh' versionCode='92' versionName='1.2611.60.zh' platformBuildVersionName='16' platformBuildVersionCode='36' compileSdkVersion='36' compileSdkVersionCodename='16'
application-label:'例假管家'
launchable-activity: name='com.drip.MainActivity'  label='例假管家' icon=''
native-code: 'arm64-v8a'
14M	drip/android/app/build/outputs/apk/release/app-release.apk
https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.60.zh
title:	例假管家 1.2611.60.zh
tag:	v1.2611.60.zh
draft:	false
prerelease:	false
immutable:	false
author:	github-actions[bot]
created:	2026-12-18T02:45:33Z
published:	2026-12-18T03:02:57Z
url:	https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.60.zh
asset:	drip-zh-1.2611.60.zh.apk
--
- 修复：体温输入框清空后保存，会把 0 ℃ 写进库（Number('') === 0），图表被拉到 0、3 over 6 判定被污染；现在空值等于删除，非数字一律不写
- 修复：「关于」页正文让用户去看「常见问题页面」，而那个入口早已删掉；改为指向「设置 → 数据 → 导出 / 备份」
- 修复：「查看本分支源码」打开的是仓库根目录，而默认分支 main 只有 CI 与文档，看不到代码；改为直达 zh-cn 分支
- 测试：新增体温输入解析用例 5 条，35 套件 225 用例全绿
```
