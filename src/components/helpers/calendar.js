import { LocaleConfig } from 'react-native-calendars'

import { Colors, Fonts, Sizes } from '../../styles'
import { getMonthNames, getWeekdayNames } from './format-date'
import i18n from '../../i18n/i18n'

const setCalendarLocale = (language, t) => {
  LocaleConfig.locales[language] = {
    monthNames: getMonthNames('long'),
    monthNamesShort: getMonthNames('short'),
    dayNames: getWeekdayNames('long'),
    dayNamesShort: getWeekdayNames('short'),
    today: t('cycleDay.today'),
  }
  LocaleConfig.defaultLocale = language
}

export const syncCalendarLocaleWithLanguage = () => {
  const onLanguageChanged = (language) => setCalendarLocale(language, i18n.t)
  i18n.on('languageChanged', onLanguageChanged)
  return () => i18n.off('languageChanged', onLanguageChanged)
}

export const calendarTheme = {
  calendarBackground: Colors.background,
  dayTextColor: Colors.ink,
  monthTextColor: Colors.ink,
  textDayFontFamily: Fonts.main.fontFamily,
  textMonthFontFamily: Fonts.bold.fontFamily,
  textMonthFontWeight: Fonts.bold.fontWeight,
  textDayHeaderFontFamily: Fonts.bold.fontFamily,
  textDayHeaderFontWeight: Fonts.bold.fontWeight,
  textDayFontSize: Sizes.small,
  textDayFontWeight: Fonts.main.fontWeight,
  textMonthFontSize: Sizes.subtitle,
  textDayHeaderFontSize: Sizes.small,
  textSectionTitleColor: Colors.inkFaint,
  textDisabledColor: Colors.greyLight,
}

// 预测窗口里可能混着已经过去的日期（例如一百多天没记新周期，三个窗口全在过去），
// 日历不该在过去的日子上画「预计经期」的圈：那几天已经过去了，画上去只会让人
// 以为预测失灵。这里只保留今天及以后的日期。
// 中心日（实心）如果也被过滤掉，就把窗口里最早剩下的那天当实心，
// 否则整段窗口会全是虚线、看不出「最可能哪天」。
export const buildPredictionByDate = (windows, todayString) => {
  const predictionByDate = {}
  ;(windows || []).forEach(({ dates, center }) => {
    const kept = (dates || []).filter((day) => day >= todayString)
    if (!kept.length) return
    const solidDay = kept.includes(center) ? center : kept[0]
    kept.forEach((day) => {
      predictionByDate[day] = day === solidDay ? 'solid' : 'dashed'
    })
  })
  return predictionByDate
}
