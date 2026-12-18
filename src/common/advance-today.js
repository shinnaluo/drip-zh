// 选中的日期要不要跟着零点一起走。
// 之前只有各页面的「今天」标记会跨零点刷新（useToday），App 里那个被选中的
// date 一直停在打开应用那天：第二天早上点「记录体温」，写进去的还是昨天。
// 规则：只有当下正停在「今天」时才推一天；用户手动翻到别的日期就别动，
// 否则看着 12 日的记录会被悄悄换成 13 日。
export const advanceSelectedDate = (selected, previousToday, today) =>
  selected === previousToday ? today : selected

export default advanceSelectedDate
