# CI 构建状态

- 结果: success
- 时间: 2026-12-15 05:58:51 UTC
- 提交: 5fe5a61b9c19a5e7e0ec7dc1065e4487e8f4c0c9

## 日志尾部
```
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

BUILD SUCCESSFUL in 17m 38s
651 actionable tasks: 651 executed
Consider enabling configuration cache to speed up this build: https://docs.gradle.org/9.0.0/userguide/configuration_cache_enabling.html
total 14M
-rw-r--r-- 1 runner runner  14M Dec 15 05:58 app-release.apk
drwxr-xr-x 4 runner runner 4.0K Dec 15 05:58 baselineProfiles
-rw-r--r-- 1 runner runner  709 Dec 15 05:58 output-metadata.json
Signer #1 certificate DN: CN=drip zh, OU=personal, O=personal, L=Taizhou, ST=Zhejiang, C=CN
Signer #1 certificate SHA-256 digest: 8cfd3ace5ecf07ec0c017c86814b43a3d79233880263d09ca86bbd5a1335e373
Signer #1 certificate SHA-1 digest: 4d99213623183bdb7bccba901bf1073d85afb0d5
Signer #1 certificate MD5 digest: 178f07ef9758bd44f0f842dc254b56dc
package: name='com.drip.zh' versionCode='77' versionName='1.2611.45.zh' platformBuildVersionName='16' platformBuildVersionCode='36' compileSdkVersion='36' compileSdkVersionCodename='16'
application-label:'例假管家'
launchable-activity: name='com.drip.MainActivity'  label='例假管家' icon=''
native-code: 'arm64-v8a'
14M	drip/android/app/build/outputs/apk/release/app-release.apk
https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.45.zh
title:	例假管家 1.2611.45.zh
tag:	v1.2611.45.zh
draft:	false
prerelease:	false
immutable:	false
author:	github-actions[bot]
created:	2026-12-15T05:39:45Z
published:	2026-12-15T05:58:50Z
url:	https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.45.zh
asset:	drip-zh-1.2611.45.zh.apk
--
- 修复：只记经期时「易孕期」整天误报，现与受孕概率卡口径统一（无体温/黏液数据不再显示 NFP 判定）
- 修复：从体温提醒通知进入后按返回键会崩溃
- 修复：打开体温录入会把上一次体温自动写进当天（不再自动写库）
- 新增：快速记录写入后可直接「撤销」，写错不用翻日历
- 新增：自动备份列表，可一键恢复到某一备份；清空数据前也会先备份
- 新增：统计页补「平均经期 / 最近一次经期 / 有同房天数 / 已记录天数」
- 新增：底栏补「首页」「设置」，任意页面都能一键回首页
- 新增：经期超过 7 天的提示（之前只有文案没有逻辑），异常阈值改为与个人基线比较
- 优化：图表每列不再各自查库（一次算完），首页与图表的数据库查询做了缓存
- 优化：提醒一次排满未来 3 个周期，不再只提醒一次
- 清理：去掉 SD 卡读写、勿扰访问、前台服务等多余权限；删除语言切换死代码
- 图标：Android 13+ 主题图标改用真正的单色层；通知小图标换成新五瓣花
- 构建：CI 增加 TypeScript 类型检查
```
