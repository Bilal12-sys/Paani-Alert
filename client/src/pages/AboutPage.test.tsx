// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import AboutPage from './AboutPage'

vi.mock('../hooks/usePageMotion', () => ({ usePageMotion: () => undefined }))

describe('AboutPage', () => {
  it('renders the Paani Alert intro, logo, project pillars, and map link', () => {
    render(<MemoryRouter><AboutPage /></MemoryRouter>)

    expect(screen.getByRole('heading', { name: /water issues deserve to be seen/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Paani Alert' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'A clearer city view' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Local voices, visible' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Updates that move' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /explore live map/i })).toHaveAttribute('href', '/')
  })
})
