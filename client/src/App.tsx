import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { FiMenu } from 'react-icons/fi'
import { Toaster, toast } from 'sonner'
import AppSidebar from './components/AppSidebar'
import BottomNav from './components/BottomNav'
import LoadingScreen from './components/LoadingScreen'
import MapSearchBox from './components/MapSearchBox'
import ProfileMenuButton from './components/ProfileMenuButton'
import { AppDataProvider, useAppData } from './context/AppDataContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import AboutPage from './pages/AboutPage'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import LiveMapPage from './pages/LiveMapPage'
import ProfilePage from './pages/ProfilePage'
import QueuePage from './pages/QueuePage'
import ReportPage from './pages/ReportPage'
import type { KarachiArea, Report } from './types'
import type { GeocodedPlace } from './services/geocoding'

function AppShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const isMapRoute = location.pathname === '/' || location.pathname === '/map'
  const { isLoading, reports } = useAppData()
  const { isAuthenticated, isAdmin, isAuthLoading } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [mapFocus, setMapFocus] = useState<{
    lat: number
    lng: number
    zoom?: number
    reportId?: string | null
    key: number
  } | null>(null)

  if (isAuthLoading) {
    return <LoadingScreen />
  }

  if (!isAuthenticated) {
    return (
      <div className="app-shell">
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="*" element={<Navigate to="/auth" state={{ from: location.pathname }} replace />} />
        </Routes>
        <Toaster position="bottom-center" richColors closeButton />
      </div>
    )
  }

  const mapPath = isAdmin ? '/map' : '/'

  const focusOnMap = (
    lat: number,
    lng: number,
    zoom = 15,
    reportId: string | null = null,
    message?: string,
  ) => {
    setMapFocus({ lat, lng, zoom, reportId, key: Date.now() })
    if (!isMapRoute) {
      navigate(mapPath, { state: { selectedReportId: reportId ?? undefined } })
    }
    if (message) toast.success(message)
  }

  const handleSelectArea = (area: KarachiArea) => {
    focusOnMap(area.lat, area.lng, 14, null, `Centered map on ${area.name}`)
  }

  const handleSelectReport = (report: Report) => {
    focusOnMap(report.lat, report.lng, 15, report.id)
  }

  const handleSelectLocation = (place: GeocodedPlace) => {
    setSearchQuery(place.label)
    focusOnMap(place.lat, place.lng, 15, null, `Centered map on ${place.label}`)
  }

  return (
    <div className={`app-shell no-header ${isMapRoute ? 'is-map-view' : ''}`}>
      {isLoading && <LoadingScreen />}

      {/* Global top bar: floating on Live Map, clean in-flow block on all other pages */}
      <div
        className={`floating-page-chrome ${isMapRoute ? 'is-floating' : 'is-in-flow'}`}
        aria-label="Global controls"
      >
        <button
          type="button"
          className="floating-hamburger-btn"
          aria-label="Open navigation sidebar"
          onClick={() => setSidebarOpen(true)}
        >
          <FiMenu aria-hidden="true" />
        </button>

        <MapSearchBox
          query={searchQuery}
          onQueryChange={setSearchQuery}
          reports={reports}
          onSelectArea={handleSelectArea}
          onSelectReport={handleSelectReport}
          onSelectLocation={handleSelectLocation}
        />

        <ProfileMenuButton />
      </div>

      <AppSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <Routes>
        <Route
          path="/"
          element={
            isAdmin
              ? <Navigate to="/dashboard" replace />
              : <LiveMapPage externalFocus={mapFocus} />
          }
        />
        <Route
          path="/map"
          element={<LiveMapPage externalFocus={mapFocus} />}
        />
        <Route
          path="/auth"
          element={<Navigate to={isAdmin ? '/dashboard' : '/'} replace />}
        />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/queue" element={<QueuePage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route
          path="/dashboard"
          element={isAdmin ? <DashboardPage /> : <Navigate to="/" replace />}
        />
        <Route path="/about" element={<AboutPage />} />
        <Route
          path="*"
          element={<Navigate to={isAdmin ? '/dashboard' : '/'} replace />}
        />
      </Routes>

      <BottomNav />

      <Toaster position="bottom-center" richColors closeButton />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppDataProvider>
          <AppShell />
        </AppDataProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
