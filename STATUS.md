# CI 构建状态

- 结果: cancelled
- 时间: 2026-12-15 05:36:55 UTC
- 提交: 709d0ddaa690f50c46d4d3b843d546e1a596cfd0

## 日志尾部
```

SDK 就绪
Lockfile is up to date, resolution step is skipped
Packages: +1072
++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
Progress: resolved 0, reused 0, downloaded 1, added 0
Progress: resolved 0, reused 0, downloaded 32, added 6
Progress: resolved 0, reused 0, downloaded 47, added 10
Progress: resolved 0, reused 0, downloaded 48, added 10
Progress: resolved 0, reused 0, downloaded 134, added 40
Progress: resolved 0, reused 0, downloaded 143, added 43
Progress: resolved 0, reused 0, downloaded 143, added 44
Progress: resolved 0, reused 0, downloaded 341, added 150
Progress: resolved 0, reused 0, downloaded 648, added 350
Progress: resolved 0, reused 0, downloaded 960, added 624
Progress: resolved 0, reused 0, downloaded 1026, added 1072, done

Done in 24.6s using pnpm v10.33.0
PASS src/test/get-predicted-menses.spec.js
PASS src/notifications/__tests__/period.spec.ts
  ● Console

    console.info
      🌐 i18next is maintained with support from Locize — consider powering your project with managed localization (AI, CDN, integrations): https://locize.com 💙

      at I18n.init (node_modules/i18next/dist/cjs/i18next.js:1772:90)

PASS src/test/cycle-prediction-weighted.spec.js
PASS src/test/nfp-rules.spec.js
PASS src/test/cycle-length.spec.js
PASS src/test/conception-probability.spec.js

Test Suites: 6 passed, 6 total
Tests:       50 passed, 50 total
Snapshots:   0 total
Time:        1.793 s
Ran all test suites matching /src\/test\/nfp-rules.spec.js|src\/test\/conception-probability.spec.js|src\/test\/get-predicted-menses.spec.js|src\/test\/cycle-prediction-weighted.spec.js|src\/test\/cycle-length.spec.js|src\/notifications\/__tests__\/period.spec.ts/i.
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0                              0
curl: (22) The requested URL returned error: 403
固定密钥下载失败，本次临时生成（下次覆盖安装会要求卸载重装）
Generating 2,048 bit RSA key pair and self-signed certificate (SHA256withRSA) with a validity of 10,000 days
	for: CN=drip zh, OU=personal, O=personal, L=Taizhou, ST=Zhejiang, C=CN
[Storing /home/runner/work/drip-zh/drip-zh/release.jks]
Downloading https://services.gradle.org/distributions/gradle-9.0.0-bin.zip
............10%.............20%.............30%.............40%.............50%............60%.............70%.............80%.............90%.............100%

Welcome to Gradle 9.0.0!

Here are the highlights of this release:
 - Configuration Cache is the recommended execution mode
 - Gradle requires JVM 17 or higher to run
 - Build scripts use Kotlin 2.2 and Groovy 4.0
 - Improved Kotlin DSL script compilation avoidance

For more details see https://docs.gradle.org/9.0.0/release-notes.html

To honour the JVM settings for this build a single-use Daemon process will be forked. For more on this, please refer to https://docs.gradle.org/9.0.0/userguide/gradle_daemon.html#sec:disabling_the_daemon in the Gradle documentation.
Daemon will be stopped at the end of the build 
```
