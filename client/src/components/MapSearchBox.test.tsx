// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MapSearchBox from './MapSearchBox'

function renderSearch(onSelectLocation = vi.fn()) {
  const onSelectArea = vi.fn()
  const onSelectReport = vi.fn()
  function Harness() {
    const [query, setQuery] = useState('')
    return <MapSearchBox
      query={query}
      onQueryChange={setQuery}
      reports={[]}
      onSelectArea={onSelectArea}
      onSelectReport={onSelectReport}
      onSelectLocation={onSelectLocation}
    />
  }
  render(<Harness />)
  return { onSelectArea, onSelectReport, onSelectLocation }
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('MapSearchBox', () => {
  it('geocodes a place name and flies to the selected real-world result', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ features: [{
        geometry: { coordinates: [67.0099, 24.8607] },
        properties: { name: 'Clifton', city: 'Karachi', country: 'Pakistan' },
      }] }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const callbacks = renderSearch()
    const input = screen.getByRole('searchbox', { name: /search karachi area/i })

    fireEvent.change(input, { target: { value: 'Clifton Karachi' } })
    fireEvent.submit(input.closest('form')!)

    const result = await screen.findByRole('button', { name: /clifton, karachi, pakistan/i })
    fireEvent.mouseDown(result)

    expect(fetchMock).toHaveBeenCalledOnce()
    expect(callbacks.onSelectLocation).toHaveBeenCalledWith({
      label: 'Clifton, Karachi, Pakistan',
      lat: 24.8607,
      lng: 67.0099,
    })
  })

  it('accepts latitude and longitude without a geocoder request', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const callbacks = renderSearch()
    const input = screen.getByRole('searchbox', { name: /search karachi area/i })

    fireEvent.change(input, { target: { value: '24.8607, 67.0099' } })
    fireEvent.submit(input.closest('form')!)

    await waitFor(() => expect(callbacks.onSelectLocation).toHaveBeenCalledWith({
      label: '24.86070, 67.00990',
      lat: 24.8607,
      lng: 67.0099,
    }))
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
