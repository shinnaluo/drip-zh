import * as React from 'react'
import { render, screen } from '@testing-library/react-native'
import Logo from '../components/header/logo'
import i18n from '../i18n/i18n'

describe('Logo', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  test('renders the app name', async () => {
    render(<Logo />)
    screen.getByText(i18n.t('appName'))
  })
})
