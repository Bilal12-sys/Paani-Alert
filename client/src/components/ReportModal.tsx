import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FiArrowUpRight,
  FiCamera,
  FiCrosshair,
  FiMapPin,
  FiShield,
  FiX,
} from 'react-icons/fi'
import { HiSparkles } from 'react-icons/hi2'
import { toast } from 'sonner'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import { findAreaByName, findNearestAreas, KARACHI_AREAS } from '../data/areas'
import { analyzeReportApi } from '../services/api'
import type { IssueType, Report } from '../types'

interface ReportModalProps {
  open: boolean
  initialCoords?: { lat: number; lng: number } | null
  onClose: () => void
  onCreated: (report: Report) => void
}

export default function ReportModal({
  open,
  initialCoords = null,
  onClose,
  onCreated,
}: ReportModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeTimerRef = useRef<number | null>(null)
  const navigate = useNavigate()
  const { addReport } = useAppData()
  const { isAuthenticated } = useAuth()
  const [isClosing, setIsClosing] = useState(false)

  const [type, setType] = useState<IssueType>('Flooded street')
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [locationStatus, setLocationStatus] = useState<'idle' | 'asking' | 'granted' | 'denied'>('idle')
  const [area, setArea] = useState(KARACHI_AREAS[0].name)
  const [description, setDescription] = useState('')
  const [photo, setPhoto] = useState<File | undefined>()
  const [photoPreview, setPhotoPreview] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const nearestAreas = useMemo(() => {
    if (coords) {
      return findNearestAreas(coords.lat, coords.lng, 3)
    }
    return KARACHI_AREAS.slice(0, 3).map((item) => ({ ...item, distanceKm: null as number | null }))
  }, [coords])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current)
        closeTimerRef.current = null
      }
      setIsClosing(false)
      dialog.showModal()
      if (initialCoords) {
        setCoords(initialCoords)
        setLocationStatus('granted')
        const closest = findNearestAreas(initialCoords.lat, initialCoords.lng, 1)[0]
        if (closest) setArea(closest.name)
      } else {
        requestLocation()
      }
    } else if (!open && dialog.open) {
      setIsClosing(false)
      dialog.close()
    }
  }, [open, initialCoords])

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
    }
  }, [])

  const smoothClose = (after?: () => void) => {
    const dialog = dialogRef.current
    if (!dialog || !dialog.open || isClosing) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.close()
      after?.()
      return
    }
    setIsClosing(true)
    closeTimerRef.current = window.setTimeout(() => {
      setIsClosing(false)
      dialog.close()
      after?.()
      closeTimerRef.current = null
    }, 260)
  }

  useEffect(() => {
    if (!photo) {
      setPhotoPreview('')
      return
    }
    const url = URL.createObjectURL(photo)
    setPhotoPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('denied')
      return
    }
    setLocationStatus('asking')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const next = { lat: position.coords.latitude, lng: position.coords.longitude }
        setCoords(next)
        setLocationStatus('granted')
        const closest = findNearestAreas(next.lat, next.lng, 1)[0]
        if (closest) setArea(closest.name)
      },
      () => {
        setLocationStatus('denied')
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!isAuthenticated) {
      dialogRef.current?.close()
      toast.info('Please sign in to submit a report.')
      navigate('/auth', { state: { from: '/' } })
      return
    }

    const matchedArea = findAreaByName(area)
    const rawDesc =
      description.trim() ||
      `${type} reported near ${matchedArea.name}. Residents advised to use caution.`

    const reportLat = coords?.lat ?? matchedArea.lat
    const reportLng = coords?.lng ?? matchedArea.lng

    setIsSubmitting(true)
    setIsAnalyzing(true)

    try {
      const ai = await analyzeReportApi({
        type,
        area: matchedArea.name,
        description: rawDesc,
        photoFile: photo,
      })
      setIsAnalyzing(false)

      const structuredDesc =
        ai && ai.reason && ai.aiSource === 'gemini'
          ? `${rawDesc}\n\nAI Summary: ${ai.reason}`
          : rawDesc

      const title =
        ai && ai.issueDetected && ai.aiSource === 'gemini'
          ? ai.issueDetected
          : `${type} near ${matchedArea.name.split(',')[0]}`

      const newReport = await addReport({
        title,
        area: matchedArea.name,
        type,
        description: structuredDesc,
        photoFile: photo,
        lat: reportLat,
        lng: reportLng,
      })

      setDescription('')
      setPhoto(undefined)
      toast.success(`Report saved for ${newReport.area}`)
      onCreated(newReport)
      smoothClose()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to submit report.')
    } finally {
      setIsAnalyzing(false)
      setIsSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={`app-dialog app-dialog-wide quick-report-dialog ${isClosing ? 'is-closing' : ''}`}
      aria-labelledby="quick-report-title"
      onCancel={(event) => {
        event.preventDefault()
        smoothClose()
      }}
      onClose={() => {
        setIsClosing(false)
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          smoothClose()
        }
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-header quick-report-head">
          <div className="quick-report-title-row">
            <h2 id="quick-report-title">Quick Report</h2>
            <p className="dialog-subtitle">Pin an issue right onto the live Karachi map.</p>
          </div>
          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Close report dialog"
            autoFocus
            onClick={() => smoothClose()}
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        {isAnalyzing && (
          <div className="gemini-loading-banner" role="status" aria-live="polite">
            <span className="gemini-spinner" aria-hidden="true" />
            <div>
              <strong>Gemini AI is preparing your report…</strong>
              <span>Turning your note into a clear, short document.</span>
            </div>
            <HiSparkles className="gemini-sparkle" aria-hidden="true" />
          </div>
        )}

        <form className="quick-report-form" onSubmit={handleSubmit}>
          <div className="quick-report-grid">
            {/* Left column: Allow Location, Issue Type, Nearest Area */}
            <div className="quick-report-col">
              <div className={`location-prompt-bar ${locationStatus}`}>
                <FiMapPin aria-hidden="true" />
                <span>
                  {locationStatus === 'asking' && 'Finding your live location…'}
                  {locationStatus === 'granted' && 'Location locked — nearest areas ready.'}
                  {locationStatus === 'denied' && 'Location off — default Karachi areas.'}
                  {locationStatus === 'idle' && 'Allow location for accurate pinning.'}
                </span>
                <button
                  type="button"
                  className="location-prompt-btn"
                  onClick={requestLocation}
                >
                  <FiCrosshair size={13} aria-hidden="true" />
                  {locationStatus === 'granted' ? 'Refresh' : 'Allow'}
                </button>
              </div>

              <label className="field-label">
                Issue Type
                <select
                  className="field-select base-select"
                  value={type}
                  onChange={(event) => setType(event.target.value as IssueType)}
                >
                  <option value="Flooded street">Flooded street</option>
                  <option value="Water leak">Water leak</option>
                </select>
              </label>

              <label className="field-label">
                Nearest Area / Neighborhood
                <select
                  className="field-select base-select"
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                >
                  {nearestAreas.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.distanceKm !== null
                        ? `${item.name} (${item.distanceKm.toFixed(1)} km away)`
                        : item.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Right column: Description + Image */}
            <div className="quick-report-col">
              <label className="field-label quick-report-desc-field">
                Description
                <textarea
                  className="field-textarea"
                  rows={4}
                  required
                  placeholder="Write a short description of the leak or flooded street..."
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </label>

              <div className="field-label">
                <span>Photo <em className="field-optional">(optional)</em></span>
                <label className={`styled-photo-drop quick-report-img-drop ${photoPreview ? 'has-photo' : ''}`}>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => setPhoto(event.target.files?.[0])}
                  />
                  {photoPreview ? (
                    <div className="styled-photo-preview">
                      <img src={photoPreview} alt="Selected report preview" />
                      <span>{photo?.name}</span>
                    </div>
                  ) : (
                    <div className="styled-photo-empty">
                      <span className="styled-photo-icon">
                        <FiCamera aria-hidden="true" />
                      </span>
                      <strong>Upload Photo</strong>
                      <span>PNG, JPG or WEBP</span>
                    </div>
                  )}
                </label>
              </div>
            </div>
          </div>

          <div className="dialog-actions quick-report-footer">
            <div className="dialog-hint">
              <FiShield aria-hidden="true" />
              <span>Need to pinpoint on the full map?</span>
              <button
                type="button"
                className="dialog-inline-link"
                onClick={() => smoothClose(() => navigate('/report'))}
              >
                Open full form
              </button>
            </div>

            <div className="quick-report-btns">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => smoothClose()}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={isSubmitting}>
                {isAnalyzing
                  ? 'Analyzing...'
                  : isSubmitting
                    ? 'Saving...'
                    : 'Add to Live Map'}
                <FiArrowUpRight aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </dialog>
  )
}
