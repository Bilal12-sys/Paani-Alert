import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import LoadingScreen from './components/LoadingScreen'
import SiteFooter from './components/SiteFooter'
import SiteHeader from './components/SiteHeader'
import { AppDataProvider, useAppData } from './context/AppDataContext'
import AboutPage from './pages/AboutPage'
import LiveMapPage from './pages/LiveMapPage'
import QueuePage from './pages/QueuePage'
import ReportPage from './pages/ReportPage'

function AppShell() {
  const location = useLocation()
  const isMapRoute = location.pathname === '/'
  const { isLoading } = useAppData()

  return (
    <div className="app-shell">
      {isLoading && <LoadingScreen />}

      <SiteHeader />

      <Routes>
        <Route path="/" element={<LiveMapPage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/queue" element={<QueuePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<LiveMapPage />} />
      </Routes>

      {!isMapRoute && <SiteFooter />}

      <Toaster position="bottom-center" richColors closeButton />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppDataProvider>
        <AppShell />
      </AppDataProvider>
    </BrowserRouter>
  )
}
