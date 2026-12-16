import AsyncStorage from '@react-native-async-storage/async-storage'
import { Appearance } from 'react-native'

export type ThemeMode = 'system' | 'light' | 'dark'

const THEME_KEY = 'themeMode'

// 颜色由 Android 资源（values / values-night）提供，
// 这里只负责告诉系统用哪套资源：切换后会重建 Activity，资源重新解析。
export function applyThemeMode(mode: ThemeMode): void {
  const scheme = mode === 'system' ? 'unspecified' : mode
  try {
    // RN 的类型定义只写了 null，原生侧接受 'unspecified' 表示跟随系统
    Appearance.setColorScheme(scheme as 'light' | 'dark')
  } catch (error) {
    console.warn('Failed to apply color scheme', error)
  }
}

export async function saveThemeMode(mode: ThemeMode): Promise<void> {
  try {
    await AsyncStorage.setItem(THEME_KEY, mode)
  } catch {
    console.error(`Failed to store theme mode ${mode}`)
  }
}

export async function loadThemeMode(): Promise<ThemeMode> {
  try {
    const stored = await AsyncStorage.getItem(THEME_KEY)
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      return stored
    }
  } catch {
    console.error('Failed to read theme mode')
  }
  return 'system'
}
