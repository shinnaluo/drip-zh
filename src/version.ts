// 应用版本号的唯一来源是项目根目录的 package.json（version / versionCode）。
// 「设置 - 关于」显示这里的值，android/app/build.gradle 也从同一个文件读，
// 两处不可能再漂移。
import pkg from '../package.json'

export const APP_VERSION: string = pkg.version
