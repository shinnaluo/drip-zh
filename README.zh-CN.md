# drip 简体中文版（个人汉化分支）

基于上游 [bloodyhealth/drip](https://gitlab.com/bloodyhealth/drip)（AGPL-3.0）的本地汉化分支。
上游官方只有英语和德语两种语言，此分支补上了简体中文，并让首次启动跟随系统语言。

## 改了什么

| 文件 | 改动 |
| --- | --- |
| `src/i18n/zh.json` | 新增，完整简体中文翻译，332 条词条，占位符（`{{count}}`、`$t(...)`）与英文完全一致 |
| `src/i18n/i18n.js` | 注册 `zh-CN` 资源 |
| `src/i18n/constants.ts` | 语言列表加入 `'zh-CN'`，设置里的语言切换会出现“简体中文” |
| `src/components/helpers/home.js` | 中文不追加序数后缀（`28th` → `28`），首页显示“28 天（本周期）” |
| `src/local-storage.ts` | 未设置过语言时跟随系统语言：中文环境默认简体中文，其它默认英文 |
| `src/test/local-storage.spec.ts` | 回退语言的测试改为不依赖运行机器的 locale |
| `.github/workflows/build-apk.yml` | 新增，推送后在 GitHub 上自动编译出可安装的 APK |

术语约定：`fertility` 译为生育力，`fertile / infertile` 译为易孕期 / 非易孕期（比"可孕期"更贴合症状体温法的语境，且不暗示避孕可靠性），`cervical mucus` 译为宫颈黏液，`sympto-thermal method` 译为症状体温法。

## 怎么拿到能装的 APK

安卓需要自己编译，iOS 还需要 Apple 开发者签名，本分支只覆盖安卓。

**方式一：GitHub Actions（推荐，不用装环境）**

1. 在 GitHub 新建一个空仓库，把本目录推上去（`git remote add mine <你的仓库地址> && git push -u mine main`）。
2. 仓库的 Actions 页面会跑"构建 Android APK"，完成后在该次运行底部的 Artifacts 里下载 `drip-zh-release-apk`。
3. 手机上允许"安装未知来源应用"，装上即可。

CI 里会临时生成一个签名密钥（别名 `drip`，密码 `dripcidrip`）。**如果你打算长期用、以后还要覆盖升级，请把它换成自己的密钥并妥善保存**，否则换签名后必须先卸载再装，数据会丢。

**方式二：本机编译**

```bash
# 需要 Node >= 20.20.2、pnpm 10、JDK 17、Android SDK（platform 36 / build-tools 36.0.0）
pnpm install --frozen-lockfile
cd android && ./gradlew assembleDebug      # 产物：android/app/build/outputs/apk/debug/app-debug.apk
```

Debug 包用自带的调试签名，直接能装，适合自己用；Release 包需要按 `android/app/build.gradle` 里的 `DRIP_RELEASE_*` 属性传入自己的密钥。

**方式三：只在开发时看效果**

```bash
pnpm install && pnpm start    # 另开一个终端 pnpm android
```

## 跟上上游更新

```bash
git remote add upstream https://gitlab.com/bloodyhealth/drip.git
git fetch upstream
git rebase upstream/main      # 有冲突时，绝大多数冲突都在 src/i18n/*.json，保留两边的键即可
```

上游新增词条后，跑一下自检脚本对比 `en.json` 和 `zh.json` 的键差集，把缺的补进 `zh.json`。

## 改词条

只需要编辑 `src/i18n/zh.json`，键名与 `en.json` 一一对应。两条硬性规则：

- `{{xxx}}` 占位符必须原样保留，变量名不能改，否则运行时会显示不出数字。
- `$t(...)` 是引用另一条词条，也不要改动内部路径。

## 需要知道的限制

- **只翻译了界面**。应用内"隐私政策""许可证"两页是上游的法律文本译文，仅供理解，不具法律效力，以英文原文为准。
- 应用名、包名仍是 `drip`（`com.drip`），与官方版不能共存安装，会互相覆盖，**升级前务必先在设置里导出 CSV 备份**。
- 提醒通知的渠道名（`notifications.*.channelName`）由系统在首次创建后缓存，装了旧版本再升级时，通知设置里可能仍显示旧语言，需要清除应用数据才会刷新。
- 中文的日期、月份、星期由 `Intl` 按 `zh-CN` 输出，取决于手机系统语言包，极少数精简 ROM 可能显示英文月份。
- 本项目遵循上游 AGPL-3.0，分发时请保留许可证与出处。