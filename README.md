# drip 简体中文版 · 自动构建

上游为 [bloodyhealth/drip](https://gitlab.com/bloodyhealth/drip)（AGPL-3.0），本仓库不改上游代码，只做两件事：

1. 拉取汉化好的源码（界面已全量翻译为简体中文，332 条词条）；
2. 用 GitHub Actions 在干净环境里编译出可安装的 Release APK。

## 怎么拿 APK

1. 打开本仓库的 **Actions** 页签，点最新的 `构建汉化 APK` 运行；
2. 等 10 分钟左右状态变绿；
3. 在页面底部 **Artifacts** 里下载 `drip-zh-apk`，解压得到 `app-release.apk`；
4. 手机上允许「安装未知来源应用」，装即可。

## 汉化改了什么

| 文件 | 改动 |
| --- | --- |
| `src/i18n/zh.json` | 新增，332 条词条完整中文化 |
| `src/i18n/i18n.js` | 注册 zh-CN 资源 |
| `src/i18n/constants.ts` | 语言列表加入 zh-CN，设置里可出现「简体中文」 |
| `src/components/helpers/home.js` | 中文不追加序数后缀 |
| `src/local-storage.ts` | 未设置语言时跟随系统语言 |

## 注意

- 包名仍是 `com.drip`，与官方版不能共存，会互相覆盖。已用官方 drip 记过数据的，**装之前先在设置里导出 CSV**。
- 签名密钥在 CI 里临时生成（别名 `drip-zh`，口令 `dripzh2026`）。以后要覆盖升级，必须用同一签名的包，否则只能卸载重装、数据丢失。如需长期使用，把密钥换成你自己的并妥善保存。
- 构建源使用一次性下载链接，若失效需要重新上传源码后替换工作流里的 URL。
- 本项目遵循上游 AGPL-3.0。
