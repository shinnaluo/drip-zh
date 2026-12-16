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
