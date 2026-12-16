// 只发中文版：其余语言的资源已经从安装包里移除，
// 这里保留类型是为了防止再有人把语言切换写回来
export const Languages = ['zh-CN'] as const
export type Language = (typeof Languages)[number]
