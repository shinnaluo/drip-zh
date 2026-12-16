import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

// 只带中文包：其余语言不再打进安装包
import zh from './zh.json'

const resources = {
  'zh-CN': { translation: zh },
}

i18n
  .use(initReactI18next)
  // init i18next
  // for all options read: https://www.i18next.com/overview/configuration-options
  .init({
    resources,
    lng: 'zh-CN',
    fallbackLng: 'zh-CN',

    interpolation: {
      escapeValue: false, // not needed for react as it escapes by default
    },
  })

export default i18n
