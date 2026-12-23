# CI 构建状态

- 结果: success
- 时间: 2026-12-23 13:33:45 UTC
- 提交: f96788ce9317941ed42458976d303218e44f99fc

## 日志尾部
```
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

BUILD SUCCESSFUL in 8m 28s
611 actionable tasks: 611 executed
Consider enabling configuration cache to speed up this build: https://docs.gradle.org/9.0.0/userguide/configuration_cache_enabling.html
total 14M
-rw-r--r-- 1 runner runner  14M Dec 23 13:33 app-release.apk
drwxr-xr-x 4 runner runner 4.0K Dec 23 13:33 baselineProfiles
-rw-r--r-- 1 runner runner  707 Dec 23 13:33 output-metadata.json
Signer #1 certificate DN: CN=drip zh, OU=personal, O=personal, L=Taizhou, ST=Zhejiang, C=CN
Signer #1 certificate SHA-256 digest: 20d35299923fd47640d17b2ee7660c824b963c7e384b249ce1c94cad9d1a3969
Signer #1 certificate SHA-1 digest: c17379d163a4b3b0a72c872f84201785330f279c
Signer #1 certificate MD5 digest: a26bf898de56e88ec93b2ded14bb1bf2
package: name='com.drip.zh' versionCode='122' versionName='2.0.23.zh' platformBuildVersionName='16' platformBuildVersionCode='36' compileSdkVersion='36' compileSdkVersionCodename='16'
application-label:'例假管家'
launchable-activity: name='com.drip.MainActivity'  label='例假管家' icon=''
native-code: 'arm64-v8a'
14M	drip/android/app/build/outputs/apk/release/app-release.apk
https://github.com/shinnaluo/drip-zh/releases/tag/v2.0.23.zh
title:	例假管家 2.0.23.zh
tag:	v2.0.23.zh
draft:	false
prerelease:	false
immutable:	false
author:	github-actions[bot]
created:	2026-12-23T12:31:50Z
published:	2026-12-23T13:33:44Z
url:	https://github.com/shinnaluo/drip-zh/releases/tag/v2.0.23.zh
asset:	drip-zh-2.0.23.zh.apk
--
**2.0.23.zh（versionCode 122）· 五轮自查的修复与两处算法改进**

- 预测：本周期已经超过预测日时，预测窗口不再整体画到几个月前（以前三个窗口全在过去、未来一个都没有）；现在跳过落在过去的窗口，继续往后给出 3 个未来窗口，日历与首页同一套结果
- 预测：距上次经期超过 99 天属于「记录断档」，不再从几个月前的起点往后推，也不再装作没有预测：首页那行回到「先补记一次经期」，和「距上次经期 N 天」的卡片不再互相打架
- 统计：「查看周期详情」在断档时，周期一列显示「—」（以前把 null 塞进「N 天」，会印出「null 天」或者只剩一个「天」）
- 口径：预测样本窗口（6）与「一个周期最多算到第几天」（99）各自收敛到唯一定义。以前首页的「不规律 / 偏离中位数 / 经期过长」还在自己写死 6，体温摘要自己写死 99，改一处另两处不跟着动，两块数据会各看各的样本
- 性能：统计页经期天数由「每个周期扫一遍整张出血表」改为一次建索引（40 周期 / 约 180 天出血：200 次 551 ms → 2 ms，结果逐项一致）；周期长度整表按实例缓存（200 个起点 × 200 次：297 ms → 4 ms，随机数据与从零重算逐项一致）；周期第几天与 sympto 周期格式化也按版本缓存
- 测试：113 个套件 / 709 条用例全绿（tsc / eslint / prettier / 相对 import / jest）

升级提示：与前几版同一个固定密钥签名，可直接覆盖安装；升级前建议在「设置 → 数据」导出一份备份。
```
