import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConsentBanner } from './ConsentBanner'

describe('analytics: banner', () => {
  it('FR1.1 names Google Analytics and cookies, and offers both choices in the same style', async () => {
    const user = userEvent.setup()
    const onChoose = vi.fn()
    const onShowPrivacy = vi.fn()
    render(<ConsentBanner onChoose={onChoose} onShowPrivacy={onShowPrivacy} />)

    const banner = screen.getByRole('region', { name: 'Counting visits' })
    expect(banner).toHaveTextContent(/Google Analytics count visits and the features you use/)
    expect(banner).toHaveTextContent(/cookies/)

    const refuse = screen.getByRole('button', { name: 'Refuse' })
    const accept = screen.getByRole('button', { name: 'Accept' })
    expect(accept.className).toBe(refuse.className)

    await user.click(refuse)
    await user.click(accept)
    expect(onChoose.mock.calls).toEqual([['refused'], ['accepted']])

    await user.click(screen.getByRole('button', { name: 'Privacy' }))
    expect(onShowPrivacy).toHaveBeenCalledOnce()
  })
})
