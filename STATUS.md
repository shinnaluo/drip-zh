# CI 构建状态

- 结果: success
- 时间: 2026-12-15 07:18:49 UTC
- 提交: c7fb314a6fad4da409320e9580ce614fe82ef9f1

## 日志尾部
```
Where: sdk.dir property in local.properties file. Problem: Directory does not exist


[Incubating] Problems report is available at: file:///home/runner/work/drip-zh/drip-zh/drip/android/build/reports/problems/problems-report.html

Deprecated Gradle features were used in this build, making it incompatible with Gradle 10.

You can use '--warning-mode all' to show the individual deprecation warnings and determine if they come from your own scripts or plugins.

For more on this, please refer to https://docs.gradle.org/9.0.0/userguide/command_line_interface.html#sec:command_line_warnings in the Gradle documentation.

BUILD SUCCESSFUL in 16m 22s
609 actionable tasks: 609 executed
Consider enabling configuration cache to speed up this build: https://docs.gradle.org/9.0.0/userguide/configuration_cache_enabling.html
total 14M
-rw-r--r-- 1 runner runner  14M Dec 15 07:18 app-release.apk
drwxr-xr-x 4 runner runner 4.0K Dec 15 07:18 baselineProfiles
-rw-r--r-- 1 runner runner  709 Dec 15 07:18 output-metadata.json
Signer #1 certificate DN: CN=drip zh, OU=personal, O=personal, L=Taizhou, ST=Zhejiang, C=CN
Signer #1 certificate SHA-256 digest: 20d35299923fd47640d17b2ee7660c824b963c7e384b249ce1c94cad9d1a3969
Signer #1 certificate SHA-1 digest: c17379d163a4b3b0a72c872f84201785330f279c
Signer #1 certificate MD5 digest: a26bf898de56e88ec93b2ded14bb1bf2
package: name='com.drip.zh' versionCode='78' versionName='1.2611.46.zh' platformBuildVersionName='16' platformBuildVersionCode='36' compileSdkVersion='36' compileSdkVersionCodename='16'
application-label:'例假管家'
launchable-activity: name='com.drip.MainActivity'  label='例假管家' icon=''
native-code: 'arm64-v8a'
14M	drip/android/app/build/outputs/apk/release/app-release.apk
title:	例假管家 1.2611.46.zh
tag:	v1.2611.46.zh
draft:	false
prerelease:	false
immutable:	false
author:	github-actions[bot]
created:	2026-12-15T07:01:01Z
published:	2026-12-15T07:14:16Z
url:	https://github.com/shinnaluo/drip-zh/releases/tag/v1.2611.46.zh
asset:	drip-zh-1.2611.46.zh.apk
--
- 修复（重要）：开启生育力追踪但还没有体温/黏液数据时，首页会因解构 undefined 直接崩溃
- 修复：周期计算用 UTC 日期当「今天」，与界面用的本地日期不一致，早上 8 点前看预测会差一天
- 修复：首页「易孕/峰值」与图表淡红底各算一套，标出的日子对不上，现统一为一套算法
- 修复：恢复备份会直接覆盖当前数据，现在覆盖前先自动存一份
- 修复：备份文件名用 UTC 时间，列表里显示的时间比实际早 8 小时
- 修复：快速记录「房事」会顺手写入「无避孕措施」，不再替用户做这个选择
- 修复：导出/导入的加载转圈是假的（没 await），异常时还会一直转
- 修复：日历上画了排卵试纸强阳的标记，图例里却没有
- 修复：「关于」页版本号仍显示 1.2611.27.a，现与安装包一致
- 新增：怀孕模式可以手动选末次月经日期（之前只能自动推，孕周会一直错）
- 新增：日历加「回到今天」按钮
- 新增：备份列表可以单条删除
- 新增：开了生育力追踪却没有症状数据时，首页会提示先去记体温
- 优化：首页去掉单独占一张卡的模式说明，模式移到日期行
- 优化：设置页十个记录开关默认折叠，并显示已开启几项
- 优化：统计页「上次经期」不再把正在进行的那次算进去
- 优化：图表高度按「窗口 - 头部 - 底栏」计算，不再用 height*0.7 硬算
- 优化：cycleModule 与体温/症状查询加缓存，减少重复全表扫描
- 优化：修复 getCycleLengthStats 原地排序污染入参（会让「最近一次」取错）
- 清理：删除 2 个无人引用的设置组件、去掉未使用的 react-native-permissions 依赖
- 清理：通知底色、图表线、阴影色统一走常量，不再散落硬编码色值
- 测试：修好全部 8 个历史失败用例，单测 31 个套件 / 194 个用例全绿，CI 改为跑全量
```
