import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { FiClock, FiMapPin, FiSearch, FiX } from 'react-icons/fi'
import { KARACHI_AREAS } from '../data/areas'
import { geocodePlaces, type GeocodedPlace } from '../services/geocoding'
import type { KarachiArea, Report } from '../types'

interface MapSearchBoxProps {
  query: string
  onQueryChange: (value: string) => void
  reports: Report[]
  onSelectArea: (area: KarachiArea) => void
  onSelectReport: (report: Report) => void
  onSelectLocation: (place: GeocodedPlace) => void
}

export default function MapSearchBox({
  query,
  onQueryChange,
  reports,
  onSelectArea,
  onSelectReport,
  onSelectLocation,
}: MapSearchBoxProps) {
  const [focused, setFocused] = useState(false)
  const [places, setPlaces] = useState<GeocodedPlace[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [searchMessage, setSearchMessage] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const requestRef = useRef<AbortController | null>(null)

  useEffect(() => () => requestRef.current?.abort(), [])

  useEffect(() => {
    if (!focused) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFocused(false)
        inputRef.current?.blur()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [focused])

  const matches = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return { areas: KARACHI_AREAS.slice(0, 6), reports: reports.slice(0, 3) }

    const areas = KARACHI_AREAS.filter((area) =>
      area.name.toLowerCase().includes(normalizedQuery),
    ).slice(0, 5)
    const matchingReports = reports
      .filter((report) =>
        `${report.area} ${report.title} ${report.type}`.toLowerCase().includes(normalizedQuery),
      )
      .slice(0, 4)
    return { areas, reports: matchingReports }
  }, [query, reports])

  const updateQuery = (value: string) => {
    onQueryChange(value)
    setPlaces([])
    setSearchMessage('')
  }

  const searchPlaces = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const term = query.trim()
    if (!term || isSearching) return

    const coordinateMatch = term.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
    if (coordinateMatch) {
      const lat = Number(coordinateMatch[1])
      const lng = Number(coordinateMatch[2])
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        onSelectLocation({ label: `${lat.toFixed(5)}, ${lng.toFixed(5)}`, lat, lng })
        setFocused(false)
      } else {
        setSearchMessage('Enter coordinates as latitude, longitude.')
      }
      return
    }

    const exactArea = KARACHI_AREAS.find((area) => area.name.toLowerCase() === term.toLowerCase())
    if (exactArea) {
      onSelectArea(exactArea)
      setFocused(false)
      return
    }

    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    const timeoutId = window.setTimeout(() => controller.abort(), 10000)
    setPlaces([])
    setSearchMessage('')
    setIsSearching(true)

    try {
      const results = await geocodePlaces(term, controller.signal)
      if (results.length) setPlaces(results)
      else setSearchMessage('No matching places found. Try a nearby landmark or area name.')
    } catch (error) {
      setSearchMessage(
        controller.signal.aborted
          ? 'Location search timed out. Please try again.'
          : error instanceof Error
            ? error.message
            : 'Could not search locations right now.',
      )
    } finally {
      window.clearTimeout(timeoutId)
      if (requestRef.current === controller) requestRef.current = null
      setIsSearching(false)
      setFocused(true)
    }
  }

  const showDropdown =
    focused &&
    (matches.areas.length > 0 ||
      matches.reports.length > 0 ||
      places.length > 0 ||
      isSearching ||
      Boolean(searchMessage))

  return (
    <>
      {focused && (
        <div
          className="search-white-backdrop"
          aria-hidden="true"
          onMouseDown={() => {
            setFocused(false)
            inputRef.current?.blur()
          }}
        />
      )}

      <div className={`map-search-wrap ${focused ? 'is-focused' : ''}`}>
        <form className="map-search-box" onSubmit={searchPlaces} role="search">
          <button
            type="submit"
            className="map-search-submit"
            aria-label="Search map locations"
            disabled={isSearching}
          >
            {isSearching ? (
              <span className="map-search-spinner" aria-hidden="true" />
            ) : (
              <FiSearch aria-hidden="true" />
            )}
          </button>
          <input
            ref={inputRef}
            type="search"
            aria-label="Search Karachi area, place, or coordinates"
            placeholder="Search Karachi area, landmark or coordinates..."
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => window.setTimeout(() => setFocused(false), 180)}
          />
          {query && (
            <button
              type="button"
              className="map-search-clear"
              aria-label="Clear search"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                updateQuery('')
                inputRef.current?.focus()
              }}
            >
              <FiX aria-hidden="true" />
            </button>
          )}
        </form>

        {showDropdown && (
          <div className="search-dropdown" role="group" aria-label="Search suggestions">
            {matches.reports.length > 0 && (
              <>
                <div className="search-dropdown-label">
                  {query.trim() ? 'Matching Reports' : 'Recent Reports'}
                </div>
                {matches.reports.map((report) => (
                  <button
                    key={report.id}
                    type="button"
                    className="search-result-btn"
                    onMouseDown={() => {
                      onSelectReport(report)
                      updateQuery(report.area)
                      setFocused(false)
                    }}
                  >
                    <span className="search-result-place">
                      <FiClock size={13} aria-hidden="true" />
                      <span>{report.area}</span>
                    </span>
                    <span className="search-result-meta">{report.type}</span>
                  </button>
                ))}
              </>
            )}

            {matches.areas.length > 0 && (
              <>
                <div className="search-dropdown-label">Suggested Locations</div>
                {matches.areas.map((area) => (
                  <button
                    key={area.name}
                    type="button"
                    className="search-result-btn"
                    onMouseDown={() => {
                      onSelectArea(area)
                      updateQuery(area.name)
                      setFocused(false)
                    }}
                  >
                    <span className="search-result-place">
                      <FiMapPin size={13} aria-hidden="true" />
                      <span>{area.name}</span>
                    </span>
                    <span className="search-result-meta">Jump</span>
                  </button>
                ))}
              </>
            )}

            {places.length > 0 && (
              <>
                <div className="search-dropdown-label">Places on the map</div>
                {places.map((place) => (
                  <button
                    key={`${place.lat}-${place.lng}-${place.label}`}
                    type="button"
                    className="search-result-btn"
                    onMouseDown={() => {
                      onSelectLocation(place)
                      updateQuery(place.label)
                      setFocused(false)
                    }}
                  >
                    <span className="search-result-place">
                      <FiMapPin size={13} aria-hidden="true" />
                      <span>{place.label}</span>
                    </span>
                    <span className="search-result-meta">Go</span>
                  </button>
                ))}
                <div className="search-provider">Location results by Photon · OpenStreetMap</div>
              </>
            )}

            {isSearching && (
              <p className="search-feedback" role="status">
                Searching real-world places…
              </p>
            )}
            {searchMessage && (
              <p className="search-feedback" role="status">
                {searchMessage}
              </p>
            )}
          </div>
        )}
      </div>
    </>
  )
}
