// 顶栏 Logo、抽屉「首页」这些入口原来直接用压栈导航：
// 从设置页点 Logo 回首页后，按返回又被送回设置页（底栏切 tab 是清栈的）。
// 这里把「点的是不是一个 tab」这一步拆成纯函数，方便用例覆盖。
export type NavPage = { component: string; isInMenu?: boolean }

export function isTabTarget(pages: NavPage[], component: string): boolean {
  const page = pages.find((item) => item.component === component)
  return Boolean(page && page.isInMenu)
}
