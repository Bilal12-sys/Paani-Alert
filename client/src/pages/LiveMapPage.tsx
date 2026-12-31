import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { gsap } from 'gsap'
import {
  FiCheck,
  FiCompass,
  FiCrosshair,
  FiLayers,
  FiMapPin,
  FiPlus,
  FiSliders,
  FiX,
} from 'react-icons/fi'
import { toast } from 'sonner'
import KarachiMap, { MAP_TILE_LAYERS } from '../components/KarachiMap'
import ReportDetailCard from '../components/ReportDetailCard'
import ReportDetailsDialog from '../components/ReportDetailsDialog'
import ReportModal from '../components/ReportModal'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import { KARACHI_CENTER } from '../data/areas'
import { reverseGeocode } from '../services/geocoding'
import type { MapLayerKey, Report, ReportStatus } from '../types'

interface ClickedSpotInfo {
  lat: number
  lng: number
  label: string
  summary: string
  photoUrl: string
  loading: boolean
}

const USER_PIN_COLORS = [
  '#1f7a8c',
  '#7c3aed',
  '#0d9488',
  '#2563eb',
  '#d97706',
  '#db2777',
  '#059669',
]

/** Fetches a nearby Wikimedia Commons / Wikipedia place thumbnail and summary inside Flonix. */
async function fetchNearbyPlaceInfo(lat: number, lng: number): Promise<{ summary: string; photoUrl: string }> {
  try {
    const geoUrl =
      `https://en.wikipedia.org/w/api.php?action=query&list=geosearch` +
      `&gscoord=${lat}|${lng}&gsradius=1200&gslimit=1&format=json&origin=*`
    const geoRes = await fetch(geoUrl)
    if (!geoRes.ok) return { summary: '', photoUrl: '' }
    const geoData = (await geoRes.json()) as {
      query?: { geosearch?: Array<{ pageid: number; title: string }> }
    }
    const first = geoData.query?.geosearch?.[0]
    if (!first) return { summary: '', photoUrl: '' }

    const infoUrl =
      `https://en.wikipedia.org/w/api.php?action=query&pageids=${first.pageid}` +
      `&prop=extracts|pageimages&exintro=1&explaintext=1&exsentences=2` +
      `&piprop=thumbnail&pithumbsize=520&format=json&origin=*`
    const infoRes = await fetch(infoUrl)
    if (!infoRes.ok) return { summary: '', photoUrl: '' }
    const infoData = (await infoRes.json()) as {
      query?: {
        pages?: Record<string, { extract?: string; thumbnail?: { source?: string } }>
      }
    }
    const page = infoData.query?.pages?.[String(first.pageid)]
    return {
      summary: page?.extract?.trim() || '',
      photoUrl: page?.thumbnail?.source || '',
    }
  } catch {
    return { summary: '', photoUrl: '' }
  }
}

interface LiveMapPageProps {
  externalFocus?: {
    lat: number
    lng: number
    zoom?: number
    reportId?: string | null
    key: number
  } | null
}

export default function LiveMapPage({ externalFocus = null }: LiveMapPageProps) {
  const { reports, reportCounts, updateReportStatus } = useAppData()
  const { user } = useAuth()
  const location = useLocation()
  const rootRef = useRef<HTMLElement>(null)
  const quickActionPopRef = useRef<HTMLDivElement>(null)
  const layerWrapRef = useRef<HTMLDivElement>(null)
  const layerPopRef = useRef<HTMLDivElement>(null)

  const [layer, setLayer] = useState<MapLayerKey>('light')
  const [layerMenuOpen, setLayerMenuOpen] = useState(false)
  const [quickActionsOpen, setQuickActionsOpen] = useState(false)

  const [statusFilter, setStatusFilter] = useState<'All' | ReportStatus>('All')
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const stateId = (location.state as { selectedReportId?: string } | null)?.selectedReportId
    return stateId ?? null
  })
  const [detailsReportId, setDetailsReportId] = useState<string | null>(null)
  const [quickModalOpen, setQuickModalOpen] = useState(false)
  const [prefillCoords, setPrefillCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [clickedSpot, setClickedSpot] = useState<ClickedSpotInfo | null>(null)
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lng: number; zoom?: number; key?: number } | null>(null)
  const [userPinColor] = useState(
    () => USER_PIN_COLORS[Math.floor(Math.random() * USER_PIN_COLORS.length)],
  )
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null)

  // Respond to global search bar selections from any page
  useEffect(() => {
    if (!externalFocus) return
    setClickedSpot(null)
    setSelectedId(externalFocus.reportId ?? null)
    setFlyTarget({
      lat: externalFocus.lat,
      lng: externalFocus.lng,
      zoom: externalFocus.zoom ?? 15,
      key: externalFocus.key,
    })
  }, [externalFocus])

  // Choreographed GSAP entrance for floating map bottom dock
  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        el.querySelectorAll('.map-bottom-dock > *'),
        { y: 24, opacity: 0, scale: 0.94 },
        { y: 0, opacity: 1, scale: 1, duration: 0.52, stagger: 0.07, ease: 'back.out(1.45)', clearProps: 'transform,opacity' },
      )
    })

    return () => mm.revert()
  }, [])

  // Animate top-center Quick Actions bar opening
  useEffect(() => {
    const el = quickActionPopRef.current
    if (!quickActionsOpen || !el) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.fromTo(
        el,
        { y: -18, opacity: 0, scale: 0.92 },
        { y: 0, opacity: 1, scale: 1, duration: 0.34, ease: 'back.out(1.7)', clearProps: 'transform' },
      ).fromTo(
        el.querySelectorAll('.quick-action-chip'),
        { y: -6, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.24, stagger: 0.04, clearProps: 'transform,opacity' },
        '-=0.18',
      )
    })

    return () => mm.revert()
  }, [quickActionsOpen])

  // Animate map layer popover
  useEffect(() => {
    const el = layerPopRef.current
    if (!layerMenuOpen || !el) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        el,
        { y: 10, opacity: 0, scale: 0.94 },
        { y: 0, opacity: 1, scale: 1, duration: 0.24, ease: 'back.out(1.7)', clearProps: 'transform' },
      )
    })
    return () => mm.revert()
  }, [layerMenuOpen])

  // Close layer popover on outside click
  useEffect(() => {
    if (!layerMenuOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (layerWrapRef.current && !layerWrapRef.current.contains(event.target as Node)) {
        setLayerMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [layerMenuOpen])

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      if (statusFilter !== 'All' && report.status !== statusFilter) return false
      return true
    })
  }, [reports, statusFilter])

  const selectedReport =
    filteredReports.find((report) => report.id === selectedId) ?? null
  const detailsReport =
    reports.find((report) => report.id === detailsReportId) ?? null

  const flyTo = (lat: number, lng: number, zoom = 14) => {
    setFlyTarget({ lat, lng, zoom, key: Date.now() })
  }

  const handleStatusFilter = (next: 'All' | ReportStatus) => {
    setStatusFilter(next)
    setClickedSpot(null)
    const matching = next === 'All' ? reports : reports.filter((r) => r.status === next)
    if (matching.length > 0) {
      flyTo(matching[0].lat, matching[0].lng, 14)
      setSelectedId(matching[0].id)
    } else {
      toast.info(`No "${next}" reports pinned yet.`)
    }
  }

  const handleSelectReport = (report: Report) => {
    setClickedSpot(null)
    setSelectedId(report.id)
    flyTo(report.lat, report.lng, 15)
  }

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported on this browser.')
      return
    }
    toast.info('Finding your current location...')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        setUserCoords({ lat: latitude, lng: longitude })
        flyTo(latitude, longitude, 15)
        toast.success('Centered on your location')
      },
      () => {
        toast.error('Location permission denied or unavailable.')
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  const handleResetView = () => {
    setSelectedId(null)
    setClickedSpot(null)
    flyTo(KARACHI_CENTER[0], KARACHI_CENTER[1], 12)
  }

  const handleMapClick = async (coords: { lat: number; lng: number }) => {
    setSelectedId(null)
    setLayerMenuOpen(false)
    setClickedSpot({
      lat: coords.lat,
      lng: coords.lng,
      label: 'Loading place details…',
      summary: '',
      photoUrl: '',
      loading: true,
    })

    const [place, nearby] = await Promise.all([
      reverseGeocode(coords.lat, coords.lng).catch(() => null),
      fetchNearbyPlaceInfo(coords.lat, coords.lng),
    ])

    setClickedSpot({
      lat: coords.lat,
      lng: coords.lng,
      label: place?.label || `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
      summary: nearby.summary,
      photoUrl: nearby.photoUrl,
      loading: false,
    })
  }

  const handleUpdateStatus = async (report: Report) => {
    try {
      const updated = await updateReportStatus(report.id)
      if (updated) {
        toast.success(`${updated.area} marked as ${updated.status}`)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update report status.')
    }
  }

  const openQuickReport = (coords?: { lat: number; lng: number }) => {
    setPrefillCoords(coords ?? null)
    setQuickModalOpen(true)
  }

  const userLocationPin =
    userCoords && user
      ? { lat: userCoords.lat, lng: userCoords.lng, name: user.name, color: userPinColor }
      : null

  return (
    <main
      ref={rootRef}
      className={`map-page ${selectedReport ? 'has-selection' : ''}`}
      aria-label="Live Karachi water report map"
    >
      <KarachiMap
        reports={filteredReports}
        selected={selectedReport}
        layer={layer}
        flyTarget={flyTarget}
        clickedSpot={clickedSpot ? { lat: clickedSpot.lat, lng: clickedSpot.lng } : null}
        userLocation={userLocationPin}
        onSelect={handleSelectReport}
        onMapClick={handleMapClick}
      />

      {/* Top-center animated Quick Action filter bar */}
      {quickActionsOpen && (
        <div
          ref={quickActionPopRef}
          className="quick-action-top-center"
          role="toolbar"
          aria-label="Quick filter actions"
        >
          <button
            type="button"
            aria-pressed={statusFilter === 'All'}
            className={`quick-action-chip all ${statusFilter === 'All' ? 'active' : ''}`}
            onClick={() => handleStatusFilter('All')}
          >
            All <span className="qa-count">{reportCounts.total}</span>
          </button>

          <button
            type="button"
            aria-pressed={statusFilter === 'New'}
            className={`quick-action-chip new ${statusFilter === 'New' ? 'active' : ''}`}
            onClick={() => handleStatusFilter('New')}
          >
            <span className="qa-dot new" aria-hidden="true" />
            New <span className="qa-count">{reportCounts.newCount}</span>
          </button>

          <button
            type="button"
            aria-pressed={statusFilter === 'In progress'}
            className={`quick-action-chip progress ${statusFilter === 'In progress' ? 'active' : ''}`}
            onClick={() => handleStatusFilter('In progress')}
          >
            <span className="qa-dot progress" aria-hidden="true" />
            In Progress <span className="qa-count">{reportCounts.inProgressCount}</span>
          </button>

          <button
            type="button"
            aria-pressed={statusFilter === 'Fixed'}
            className={`quick-action-chip fixed ${statusFilter === 'Fixed' ? 'active' : ''}`}
            onClick={() => handleStatusFilter('Fixed')}
          >
            <span className="qa-dot fixed" aria-hidden="true" />
            Fixed <span className="qa-count">{reportCounts.fixedCount}</span>
          </button>

          <button
            type="button"
            className="quick-action-close"
            aria-label="Close quick actions"
            onClick={() => setQuickActionsOpen(false)}
          >
            <FiX aria-hidden="true" />
          </button>
        </div>
      )}

      {clickedSpot && !selectedReport && (
        <aside className="map-spot-card" aria-label="Selected map location">
          {clickedSpot.photoUrl && (
            <img
              src={clickedSpot.photoUrl}
              alt={clickedSpot.label}
              className="map-spot-photo"
            />
          )}
          <div className="map-spot-head">
            <div className="map-spot-title-wrap">
              <span className="map-spot-badge">
                <FiMapPin aria-hidden="true" />
                Location Details
              </span>
              <strong>{clickedSpot.loading ? 'Fetching real place data…' : clickedSpot.label}</strong>
              {clickedSpot.summary && (
                <p className="map-spot-summary">{clickedSpot.summary}</p>
              )}
              <span className="map-spot-coords">
                {clickedSpot.lat.toFixed(5)}° N, {clickedSpot.lng.toFixed(5)}° E
              </span>
            </div>
            <button
              type="button"
              className="detail-close-btn"
              aria-label="Close location card"
              onClick={() => setClickedSpot(null)}
            >
              <FiX aria-hidden="true" />
            </button>
          </div>

          <div className="map-spot-actions">
            <button
              type="button"
              className="btn-primary map-spot-link"
              onClick={() => openQuickReport({ lat: clickedSpot.lat, lng: clickedSpot.lng })}
            >
              <FiPlus size={14} aria-hidden="true" />
              Report Issue Here
            </button>
          </div>
        </aside>
      )}

      {selectedReport && (
        <ReportDetailCard
          report={selectedReport}
          onClose={() => setSelectedId(null)}
          onUpdateStatus={handleUpdateStatus}
          onViewDetails={(report) => setDetailsReportId(report.id)}
        />
      )}

      {/* Floating bottom dock: Quick Action | Report BTN | Map Options (no + / -) */}
      <div className="map-bottom-dock">
        <button
          type="button"
          className={`dock-quick-action-btn ${quickActionsOpen ? 'active' : ''}`}
          aria-expanded={quickActionsOpen}
          onClick={() => setQuickActionsOpen((prev) => !prev)}
        >
          <FiSliders aria-hidden="true" />
          <span>Quick Action</span>
          {statusFilter !== 'All' && (
            <span className={`dock-filter-badge ${statusFilter.toLowerCase().replace(/\s+/g, '-')}`}>
              {statusFilter}
            </span>
          )}
        </button>

        <button
          type="button"
          className="btn-primary dock-report-btn"
          onClick={() => openQuickReport()}
        >
          <FiPlus aria-hidden="true" />
          <span>Report Issue</span>
        </button>

        <div ref={layerWrapRef} className="dock-map-options">
          <button
            type="button"
            className="dock-opt-btn"
            aria-label="Go to my location"
            title="Go to my location"
            onClick={handleLocateMe}
          >
            <FiCrosshair aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`dock-opt-btn ${layerMenuOpen ? 'active' : ''}`}
            aria-label="Switch map layers"
            title="Map layers"
            aria-expanded={layerMenuOpen}
            onClick={() => setLayerMenuOpen((prev) => !prev)}
          >
            <FiLayers aria-hidden="true" />
          </button>

          <button
            type="button"
            className="dock-opt-btn"
            aria-label="Reset map view to Karachi"
            title="Reset view"
            onClick={handleResetView}
          >
            <FiCompass aria-hidden="true" />
          </button>

          {layerMenuOpen && (
            <div ref={layerPopRef} className="dock-layer-popover" role="menu" aria-label="Base map layer">
              {(Object.keys(MAP_TILE_LAYERS) as MapLayerKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="menuitemradio"
                  aria-checked={layer === key}
                  className={`layer-option ${layer === key ? 'active' : ''}`}
                  onClick={() => {
                    setLayer(key)
                    setLayerMenuOpen(false)
                  }}
                >
                  <span>{MAP_TILE_LAYERS[key].label}</span>
                  {layer === key && <FiCheck aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <ReportDetailsDialog
        report={detailsReport}
        onClose={() => setDetailsReportId(null)}
        onUpdateStatus={handleUpdateStatus}
      />

      <ReportModal
        open={quickModalOpen}
        initialCoords={prefillCoords}
        onClose={() => setQuickModalOpen(false)}
        onCreated={(created) => {
          setStatusFilter('All')
          setClickedSpot(null)
          setSelectedId(created.id)
          flyTo(created.lat, created.lng, 15)
        }}
      />
    </main>
  )
}
