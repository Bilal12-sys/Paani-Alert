// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import PlaceSearchField from './PlaceSearchField'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('lets a tanker request select a geocoded location outside the default Karachi list', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ features: [{
      geometry: { coordinates: [-0.1276, 51.5072] },
      properties: { name: 'London', country: 'United Kingdom' },
    }] }),
  }))
  const onSelect = vi.fn()

  function Harness() {
    const [value, setValue] = useState('')
    return <PlaceSearchField
      label="Area or neighborhood"
      value={value}
      onChange={setValue}
      onSelect={onSelect}
      placeholder="Search any place"
    />
  }

  render(<Harness />)
  fireEvent.change(screen.getByRole('textbox', { name: 'Area or neighborhood' }), {
    target: { value: 'London' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Find area or neighborhood' }))
  fireEvent.click(await screen.findByRole('button', { name: /london, united kingdom/i }))

  expect(onSelect).toHaveBeenCalledWith({ label: 'London, United Kingdom', lat: 51.5072, lng: -0.1276 })
})
