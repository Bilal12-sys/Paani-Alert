import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { FiMapPin, FiSearch } from 'react-icons/fi'
import { geocodePlaces, type GeocodedPlace } from '../services/geocoding'

type Props = {
  label: string
  value: string
  onChange: (value: string) => void
  onSelect: (place: GeocodedPlace) => void
  placeholder: string
}

export default function PlaceSearchField({ label, value, onChange, onSelect, placeholder }: Props) {
  const [focused, setFocused] = useState(false)
  const [results, setResults] = useState<GeocodedPlace[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => () => controllerRef.current?.abort(), [])

  const search = async (searchTerm: string) => {
    const query = searchTerm.trim()
    if (query.length < 3) return

    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const timeoutId = window.setTimeout(() => controller.abort(), 10000)
    setBusy(true)
    setMessage('')
    setResults([])

    try {
      const places = await geocodePlaces(query, controller.signal)
      setResults(places)
      if (!places.length) setMessage('No places found. Try a nearby landmark or full address.')
    } catch (error) {
      if (controllerRef.current === controller) {
        setMessage(controller.signal.aborted
          ? 'Location search timed out. Please try again.'
          : error instanceof Error ? error.message : 'Location search is unavailable right now.')
      }
    } finally {
      window.clearTimeout(timeoutId)
      if (controllerRef.current === controller) {
        controllerRef.current = null
        setBusy(false)
      }
    }
  }

  useEffect(() => {
    const query = value.trim()
    if (!focused || query.length < 3) return

    const timerId = window.setTimeout(() => void search(query), 600)
    return () => {
      window.clearTimeout(timerId)
      controllerRef.current?.abort()
      controllerRef.current = null
    }
  }, [value, focused])

  return <div className="place-search-field">
    <label className="field-label">
      {label}
      <div className="place-search-control" role="search">
        <input className="field-input" required maxLength={100} value={value} onChange={event => {
          controllerRef.current?.abort()
          controllerRef.current = null
          setBusy(false)
          onChange(event.target.value)
          setResults([])
          setMessage('')
        }} onFocus={() => setFocused(true)} onBlur={() => window.setTimeout(() => {
          setFocused(false)
          controllerRef.current?.abort()
          controllerRef.current = null
          setBusy(false)
        }, 180)} onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            void search(value)
          }
        }} placeholder={placeholder} />
        <button type="button" className="place-search-submit" aria-label={`Find ${label.toLowerCase()}`} disabled={busy || value.trim().length < 3} onMouseDown={event => event.preventDefault()} onClick={() => void search(value)}>
          <FiSearch aria-hidden="true" />
        </button>
      </div>
    </label>
    {busy && <span className="place-search-status" role="status">Searching real-world locations…</span>}
    {message && <span className="place-search-status" role="status">{message}</span>}
    {results.length > 0 && <div className="place-search-results" aria-label="Location results">
      {results.map(place => <button type="button" className="place-search-result" key={`${place.lat}-${place.lng}-${place.label}`} onMouseDown={event => event.preventDefault()} onClick={() => {
        onSelect(place)
        setResults([])
        setMessage('')
        setFocused(false)
      }}>
        <FiMapPin aria-hidden="true" /><span>{place.label}</span>
      </button>)}
      <span className="place-search-credit">Location results by Photon · OpenStreetMap</span>
    </div>}
  </div>
}
