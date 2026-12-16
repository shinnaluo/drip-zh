import settingsViews from './settings'

export const pages = [
  {
    component: 'Home',
    icon: 'home',
    isInMenu: true,
    labelKey: 'home',
    parent: 'Home',
  },
  {
    component: 'Calendar',
    icon: 'calendar',
    isInMenu: true,
    labelKey: 'calendar',
    parent: 'Home',
  },
  {
    component: 'Chart',
    icon: 'chart',
    isInMenu: true,
    labelKey: 'chart',
    parent: 'Home',
  },
  {
    component: 'Stats',
    icon: 'statistics',
    isInMenu: true,
    labelKey: 'stats',
    parent: 'Home',
  },
  {
    children: Object.keys(settingsViews),
    component: 'SettingsMenu',
    icon: 'settings',
    isInMenu: true,
    labelKey: 'settings',
    parent: 'Home',
  },
  {
    component: 'Reminders',
    parent: 'SettingsMenu',
  },
  {
    component: 'Customization',
    parent: 'SettingsMenu',
  },
  {
    component: 'DataManagement',
    parent: 'SettingsMenu',
  },
  {
    component: 'Password',
    parent: 'SettingsMenu',
  },
  {
    // 这条之前漏了：从设置进「外观」再按返回会直接跳回首页
    component: 'Appearance',
    parent: 'SettingsMenu',
  },
  {
    component: 'About',
    parent: 'SettingsMenu',
  },
  {
    component: 'License',
    parent: 'SettingsMenu',
  },
  {
    component: 'PrivacyPolicy',
    parent: 'SettingsMenu',
  },
  {
    component: 'CycleDay',
    parent: 'Home',
  },
  {
    component: 'NoteSearch',
    parent: 'DataManagement',
  },
  {
    component: 'TemperatureGuide',
    parent: 'Home',
  },
  {
    component: 'QuickRecord',
    parent: 'Home',
  },
]
