import i18n from '../../i18n/i18n'

// 系统弹窗（Alert.alert）不给按钮列表时，安卓会自己补一个写死英文的「OK」。
// 所以每个弹窗都要显式给按钮文案。
//
// 注意：这里必须用不带 keyPrefix 的全局 i18n 实例。如果拿页面里的 t
// （带 keyPrefix: 'sideMenu.settings.data.export' 之类）去查 shared.ok，
// 键会被拼成 sideMenu.settings.data.export.shared.ok，查不到就把整串大写
// 键名直接显示在按钮上。
export default function okButton() {
  return [{ text: i18n.t('shared.ok') }]
}
