import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { gsap } from 'gsap'
import { FiMapPin, FiPlus } from 'react-icons/fi'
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
import type { IssueType, KarachiArea, Report, ReportStatus } from '../types'

export default function LiveMapPage() {
  const { reports, reportCounts, pendingTankerCount, updateReportStatus } = useAppData()
  const location = useLocation()
  const rootRef = useRef<HTMLElement>(null)

  const [statusFilter, setStatusFilter] = useState<'All' | ReportStatus>('All')
  const [typeFilter, setTypeFilter] = useState<'All' | IssueType>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const stateId = (location.state as { selectedReportId?: string } | null)?.selectedReportId
    return stateId ?? null
  })
  const [detailsReportId, setDetailsReportId] = useState<string | null>(null)
  const [quickModalOpen, setQuickModalOpen] = useState(false)
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lng: number; zoom?: number } | null>(null)

  // Choreographed GSAP entrance for floating map HUD widgets
  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.fromTo(
        el.querySelectorAll('.map-search-wrap, .map-filter-bar'),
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
      if (typeFilter !== 'All' && report.type !== typeFilter) return false
      return true
    })
  }, [reports, statusFilter, typeFilter])

  const selectedReport =
    filteredReports.find((report) => report.id === selectedId) ?? null
  const detailsReport =
    reports.find((report) => report.id === detailsReportId) ?? null

  const handleSelectReport = (report: Report) => {
    setSelectedId(report.id)
    setFlyTarget({ lat: report.lat, lng: report.lng, zoom: 13 })
  }

  const handleSelectArea = (area: KarachiArea) => {
    setFlyTarget({ lat: area.lat, lng: area.lng, zoom: 13 })
    toast.success(`Centered map on ${area.name}`)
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
        onSelect={handleSelectReport}
      />

      <div className="map-top-bar">
        <MapSearchBox
          query={searchQuery}
          onQueryChange={setSearchQuery}
          reports={reports}
          onSelectArea={handleSelectArea}
          onSelectReport={handleSelectReport}
          onSelectLocation={(place) => {
            setSelectedId(null)
            setFlyTarget({ lat: place.lat, lng: place.lng, zoom: 15 })
            setSearchQuery(place.label)
            toast.success(`Centered map on ${place.label}`)
          }}
        />

        <MapFilterBar
          counts={reportCounts}
          statusFilter={statusFilter}
          typeFilter={typeFilter}
          onStatusFilter={setStatusFilter}
          onTypeFilter={setTypeFilter}
        />
      </div>

      {selectedReport ? (
        <ReportDetailCard
          report={selectedReport}
          onClose={() => setSelectedId(null)}
          onUpdateStatus={handleUpdateStatus}
          onViewDetails={(report) => setDetailsReportId(report.id)}
        />
      ) : (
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
              onClick={() => setQuickModalOpen(true)}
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
        onReportClick={() => setQuickModalOpen(true)}
      />

      <ReportDetailsDialog
        report={detailsReport}
        onClose={() => setDetailsReportId(null)}
        onUpdateStatus={handleUpdateStatus}
      />

      <ReportModal
        open={quickModalOpen}
        onClose={() => setQuickModalOpen(false)}
        onCreated={(created) => {
          setStatusFilter('All')
          setTypeFilter('All')
          setSelectedId(created.id)
          setFlyTarget({ lat: created.lat, lng: created.lng, zoom: 13 })
        }}
      />
    </main>
  )
}
