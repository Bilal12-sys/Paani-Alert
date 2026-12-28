import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import BottomNav from './components/BottomNav'
import LoadingScreen from './components/LoadingScreen'
import SiteFooter from './components/SiteFooter'
import SiteHeader from './components/SiteHeader'
import { AppDataProvider, useAppData } from './context/AppDataContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import AboutPage from './pages/AboutPage'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import LiveMapPage from './pages/LiveMapPage'
import ProfilePage from './pages/ProfilePage'
import QueuePage from './pages/QueuePage'
import ReportPage from './pages/ReportPage'

function AppShell() {
  const location = useLocation()
  const isMapRoute = location.pathname === '/' || location.pathname === '/map'
  const { isLoading } = useAppData()
  const { isAuthenticated, isAdmin, isAuthLoading } = useAuth()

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

  return (
    <div className={`app-shell has-bottom-nav ${isMapRoute ? 'is-map-view' : ''}`}>
      {isLoading && <LoadingScreen />}

      <SiteHeader />

      <Routes>
        <Route
          path="/"
          element={isAdmin ? <Navigate to="/dashboard" replace /> : <LiveMapPage />}
        />
        <Route
          path="/map"
          element={<LiveMapPage />}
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

      {!isMapRoute &&
        location.pathname !== '/map' &&
        location.pathname !== '/dashboard' &&
        location.pathname !== '/profile' && <SiteFooter />}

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
