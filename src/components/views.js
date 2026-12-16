import Home from './home'
import Calendar from './calendar'
import CycleDay from './cycle-day/cycle-day-overview'
import Chart from './chart/chart'
import SettingsMenu from './settings/settings-menu'
import settingsViews from './settings'
import Stats from './stats'
import TemperatureGuide from './temperature-guide'
import QuickRecord from './quick-record'
import NoteSearch from './note-search'

export const viewsList = {
  Home,
  Calendar,
  CycleDay,
  TemperatureEditView: CycleDay,
  Chart,
  SettingsMenu,
  ...settingsViews,
  Stats,
  TemperatureGuide,
  QuickRecord,
  NoteSearch,
}
