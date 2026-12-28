import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import { FiLogOut, FiMapPin, FiPlus, FiTruck, FiUser, FiX } from 'react-icons/fi'
import { toast } from 'sonner'
import KarachiMap from '../components/KarachiMap'
import MapFilterBar from '../components/MapFilterBar'
import MapLegend from '../components/MapLegend'
import MapSearchBox from '../components/MapSearchBox'
import QuickStatsCard from '../components/QuickStatsCard'
import ReportDetailCard from '../components/ReportDetailCard'
import ReportDetailsDialog from '../components/ReportDetailsDialog'
import ReportModal from '../components/ReportModal'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import { reverseGeocode } from '../services/geocoding'
import type { KarachiArea, Report, ReportStatus } from '../types'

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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export default function LiveMapPage() {
  const { reports, reportCounts, pendingTankerCount, updateReportStatus } = useAppData()
  const { user, isAdmin, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const rootRef = useRef<HTMLElement>(null)
  const avatarWrapRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  const [statusFilter, setStatusFilter] = useState<'All' | ReportStatus>('All')
  const [searchQuery, setSearchQuery] = useState('')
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

  // Animate mobile map avatar popup opening + outside click close
  useEffect(() => {
    const popup = popupRef.current
    if (!profileMenuOpen || !popup) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.fromTo(
        popup,
        { opacity: 0, y: -12, scale: 0.9 },
        { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: 'back.out(1.7)', clearProps: 'transform' },
      ).fromTo(
        popup.querySelectorAll('.avatar-popup-head, .avatar-popup-divider, .avatar-popup-actions > button'),
        { y: 8, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.22, stagger: 0.045, clearProps: 'transform,opacity' },
        '-=0.14',
      )
    })
    return () => mm.revert()
  }, [profileMenuOpen])

  useEffect(() => {
    if (!profileMenuOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (avatarWrapRef.current && !avatarWrapRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false)
      }
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [profileMenuOpen])

  // Choreographed GSAP entrance for floating map HUD widgets
  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.fromTo(
        el.querySelectorAll('.map-search-wrap, .map-filter-dock'),
        { y: -18, opacity: 0, scale: 0.96 },
        { y: 0, opacity: 1, scale: 1, duration: 0.48, stagger: 0.08, clearProps: 'transform,opacity' },
      )
        .fromTo(
          el.querySelectorAll('.map-controls-dock'),
          { x: -18, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.42, clearProps: 'transform,opacity' },
          '-=0.3',
        )
        .fromTo(
          el.querySelectorAll('.quick-stats-card, .map-bottom-right, .map-empty-card'),
          { y: 22, opacity: 0, scale: 0.95 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.5,
            stagger: 0.08,
            ease: 'back.out(1.35)',
            clearProps: 'transform,opacity',
          },
          '-=0.28',
        )
    })

    return () => mm.revert()
  }, [])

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

  const handleSelectArea = (area: KarachiArea) => {
    setClickedSpot(null)
    flyTo(area.lat, area.lng, 14)
    toast.success(`Centered map on ${area.name}`)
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

  const handleMapClick = async (coords: { lat: number; lng: number }) => {
    setSelectedId(null)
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
        flyTarget={flyTarget}
        clickedSpot={clickedSpot ? { lat: clickedSpot.lat, lng: clickedSpot.lng } : null}
        userLocation={userLocationPin}
        onSelect={handleSelectReport}
        onMapClick={handleMapClick}
        onLocateMe={handleLocateMe}
      />

      <div className="map-top-bar">
        <div className="map-top-search-row">
          <MapSearchBox
            query={searchQuery}
            onQueryChange={setSearchQuery}
            reports={reports}
            onSelectArea={handleSelectArea}
            onSelectReport={handleSelectReport}
            onSelectLocation={(place) => {
              setSelectedId(null)
              setClickedSpot(null)
              flyTo(place.lat, place.lng, 15)
              setSearchQuery(place.label)
              toast.success(`Centered map on ${place.label}`)
            }}
          />

          {user && (
            <div ref={avatarWrapRef} className="map-mobile-avatar-wrap">
              <button
                type="button"
                className={`header-avatar-btn ${profileMenuOpen ? 'open' : ''}`}
                aria-label="Open account menu"
                aria-expanded={profileMenuOpen}
                aria-haspopup="true"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="header-avatar-img" />
                ) : (
                  <span className="header-avatar-fallback">{getInitials(user.name)}</span>
                )}
              </button>

              {profileMenuOpen && (
                <div ref={popupRef} className="avatar-popup" role="menu" aria-label="User menu">
                  <div className="avatar-popup-head">
                    <div className="avatar-popup-ring">
                      {user.avatarUrl ? (
                        <img src={user.avatarUrl} alt={user.name} className="avatar-popup-img" />
                      ) : (
                        <span className="avatar-popup-fallback">{getInitials(user.name)}</span>
                      )}
                    </div>
                    <div className="avatar-popup-identity">
                      <strong className="avatar-popup-name">{user.name}</strong>
                      <span className="avatar-popup-role">{isAdmin ? 'Admin' : 'Citizen'}</span>
                    </div>
                  </div>
                  <div className="avatar-popup-divider" aria-hidden="true" />
                  <div className="avatar-popup-actions">
                    <button
                      type="button"
                      role="menuitem"
                      className="avatar-popup-item"
                      onClick={() => {
                        setProfileMenuOpen(false)
                        navigate('/profile')
                      }}
                    >
                      <FiUser aria-hidden="true" />
                      View Profile
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        className="avatar-popup-item"
                        onClick={() => {
                          setProfileMenuOpen(false)
                          navigate('/queue')
                        }}
                      >
                        <FiTruck aria-hidden="true" />
                        Tanker Queue
                      </button>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      className="avatar-popup-logout"
                      onClick={() => {
                        setProfileMenuOpen(false)
                        logout()
                        toast.info('Signed out')
                        navigate('/auth', { replace: true })
                      }}
                    >
                      <FiLogOut aria-hidden="true" />
                      Log Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <MapFilterBar
          counts={reportCounts}
          statusFilter={statusFilter}
          onStatusFilter={handleStatusFilter}
        />
      </div>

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

      {selectedReport ? (
        <ReportDetailCard
          report={selectedReport}
          onClose={() => setSelectedId(null)}
          onUpdateStatus={handleUpdateStatus}
          onViewDetails={(report) => setDetailsReportId(report.id)}
        />
      ) : (
        !clickedSpot &&
        reports.length === 0 && (
          <aside className="map-empty-card" aria-label="No reports yet">
            <span className="empty-icon-circle">
              <FiMapPin aria-hidden="true" />
            </span>
            <div className="map-empty-copy">
              <strong>No reports pinned yet</strong>
              <span>Tap below to add the first Karachi water leak or flood report.</span>
            </div>
            <button
              type="button"
              className="btn-primary map-empty-btn"
              onClick={() => openQuickReport()}
            >
              <FiPlus aria-hidden="true" />
              Add First Report
            </button>
          </aside>
        )
      )}

      <QuickStatsCard
        activeReports={reportCounts.activeCount}
        pendingTankers={pendingTankerCount}
        resolvedCount={reportCounts.fixedCount}
      />

      <MapLegend
        showCta={reports.length > 0}
        onReportClick={() => openQuickReport()}
      />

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
