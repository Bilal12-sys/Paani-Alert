import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiCheck, FiDroplet, FiHome, FiUploadCloud } from 'react-icons/fi'
import { toast } from 'sonner'
import LocationPickerMap from '../components/LocationPickerMap'
import PlaceSearchField from '../components/PlaceSearchField'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import { KARACHI_AREAS } from '../data/areas'
import { usePageMotion } from '../hooks/usePageMotion'
import { reverseGeocode } from '../services/geocoding'
import type { IssueType } from '../types'

export default function ReportPage() {
  const pageRef = useRef<HTMLElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { addReport } = useAppData()
  const { isAuthenticated } = useAuth()

  usePageMotion(pageRef)

  const [issueType, setIssueType] = useState<IssueType>('Flooded street')
  const [area, setArea] = useState(KARACHI_AREAS[0].name)
  const [coords, setCoords] = useState<[number, number]>([
    KARACHI_AREAS[0].lat,
    KARACHI_AREAS[0].lng,
  ])
  const [mapTarget, setMapTarget] = useState<[number, number]>([
    KARACHI_AREAS[0].lat,
    KARACHI_AREAS[0].lng,
  ])
  const [photoName, setPhotoName] = useState('')
  const [photoFile, setPhotoFile] = useState<File | undefined>(undefined)
  const [photoUrl, setPhotoUrl] = useState('')
  const [description, setDescription] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const coordsRef = useRef(coords)
  const reverseControllerRef = useRef<AbortController | null>(null)

  const setSelectedLocation = (lat: number, lng: number, lookUpAddress = false) => {
    const nextCoords: [number, number] = [lat, lng]
    coordsRef.current = nextCoords
    setCoords(nextCoords)
    setArea(`${lat.toFixed(5)}, ${lng.toFixed(5)}`)

    if (lookUpAddress) {
      reverseControllerRef.current?.abort()
      const controller = new AbortController()
      reverseControllerRef.current = controller
      void reverseGeocode(lat, lng, controller.signal).then((place) => {
        const current = coordsRef.current
        if (place && current[0] === lat && current[1] === lng) setArea(place.label)
      }).catch(() => undefined)
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setPhotoFile(file)
    setPhotoName(`${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result)
        toast.success('Photo added to your report')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is unavailable in this browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setSelectedLocation(position.coords.latitude, position.coords.longitude, true)
        setMapTarget([position.coords.latitude, position.coords.longitude])
        toast.success('Map pin moved to your current location.')
      },
      () => {
        toast.info('Location access denied. Search or move the map pin instead.')
      },
    )
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!isAuthenticated) {
      toast.info('Please sign in to submit a report.')
      navigate('/auth', { state: { from: '/report' } })
      return
    }
    if (!photoFile) {
      toast.error('Please add a photo of the problem.')
      return
    }
    setIsSubmitting(true)

    try {
      const report = await addReport({
        title: `${issueType} near ${area.split(',')[0]}`,
        area,
        type: issueType,
        description: description.trim(),
        lat: coords[0],
        lng: coords[1],
        photoFile,
        photoUrl: photoFile ? undefined : photoUrl || undefined,
      })

      toast.success('Report submitted')
      navigate('/', { state: { selectedReportId: report.id } })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to publish report.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main ref={pageRef} className="page-container">
      <form
        className="surface-card form-stack report-form"
        onSubmit={handleSubmit}
        data-animate
        style={{ inlineSize: '100%', maxInlineSize: '100%' }}
      >
          {!isAuthenticated && (
            <div className="auth-prompt-banner">
              Sign in before submitting a report.{' '}
              <Link to="/auth" state={{ from: '/report' }}>
                Sign in / Sign up
              </Link>
            </div>
          )}
          <div>
            <h2 className="card-section-title">Issue Type</h2>
            <div className="option-grid-2">
              <button
                type="button"
                className={`select-card ${issueType === 'Water leak' ? 'selected' : ''}`}
                onClick={() => {
                  setIssueType('Water leak')
                }}
              >
                <span className="select-card-icon">
                  <FiDroplet aria-hidden="true" />
                </span>
                <span className="select-card-content">
                  <strong>Water Leak</strong>
                  <span>Burst pipes, dripping mains, open valves</span>
                </span>
              </button>

              <button
                type="button"
                className={`select-card ${issueType === 'Flooded street' ? 'selected' : ''}`}
                onClick={() => {
                  setIssueType('Flooded street')
                }}
              >
                <span className="select-card-icon">
                  <FiHome aria-hidden="true" />
                </span>
                <span className="select-card-content">
                  <strong>Flooded Street</strong>
                  <span>Standing rainwater, clogged drains, submerged roads</span>
                </span>
              </button>
            </div>
          </div>

          <div>
            <h2 className="card-section-title">Location Selection</h2>
            <PlaceSearchField
              label="Location or neighborhood (any place)"
              value={area}
              onChange={setArea}
              placeholder="Search a city, neighborhood, street, or landmark"
              onSelect={(place) => {
                reverseControllerRef.current?.abort()
                coordsRef.current = [place.lat, place.lng]
                setArea(place.label)
                setCoords([place.lat, place.lng])
                setMapTarget([place.lat, place.lng])
              }}
            />
            <div className="coords-box report-coordinates">
              <strong>Pin: {coords[0].toFixed(5)}° N, {coords[1].toFixed(5)}° E</strong>
              <span>Drag the pin or click the map. The location field updates as you move it.</span>
            </div>
            <LocationPickerMap
              coords={coords}
              recenterTarget={mapTarget}
              onPick={setSelectedLocation}
              onUseCurrentLocation={handleUseLocation}
            />
          </div>

          <div>
            <h2 className="card-section-title">Photo Upload</h2>
            <button
              type="button"
              className="upload-zone"
              style={{ inlineSize: '100%', textAlign: 'left' }}
              onClick={() => fileInputRef.current?.click()}
            >
              {photoUrl ? (
                <img src={photoUrl} alt="Uploaded issue preview" className="upload-preview" />
              ) : (
                <span className="upload-placeholder-icon">
                  <FiUploadCloud aria-hidden="true" />
                </span>
              )}
              <span className="upload-meta">
                <strong>{photoName || 'Click to upload a street photo (JPG, PNG, WEBP)'}</strong>
                {photoName ? (
                  <span>
                    <FiCheck aria-hidden="true" />
                    Photo uploaded
                  </span>
                ) : (
                  <span className="hint">Optional — add a photo to show the issue</span>
                )}
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleFileChange}
            />
          </div>

          <label className="field-label">
            Short Note / Description
            <textarea
              className="field-textarea"
              required
              rows={3}
              placeholder="Describe the depth, road blockage, or nearest landmark..."
              value={description}
              onChange={(event) => {
                setDescription(event.target.value)
              }}
            />
          </label>

          <button type="submit" className="btn-primary report-submit" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting report…' : 'Submit report'}
          </button>
      </form>
    </main>
  )
}
