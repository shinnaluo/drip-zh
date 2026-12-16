import React from 'react'
import AcceptLicense from '../components/accept-license'

import { saveLicenseFlag } from '../local-storage'
import i18n from '../i18n/i18n'
import { render, screen, fireEvent } from './test-utils'

jest.mock('../local-storage', () => ({
  saveLicenseFlag: jest.fn(() => Promise.resolve()),
}))

describe('AcceptLicense', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('zh-CN')
  })

  test('should accept license when clicking ok button', async () => {
    const mockedSetLicense = jest.fn()
    render(<AcceptLicense setLicense={mockedSetLicense} />)

    const okButton = screen.getByText(i18n.t('shared.ok'))

    fireEvent(okButton, 'click')

    await expect(saveLicenseFlag).toHaveBeenCalled()
    expect(mockedSetLicense).toHaveBeenCalled()
  })

  test('should render cancel button', async () => {
    render(<AcceptLicense setLicense={jest.fn()} />)

    screen.getByText(i18n.t('shared.cancel'))
  })
})
