import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  FiAlertCircle,
  FiAlertTriangle,
  FiCheck,
  FiCheckCircle,
  FiChevronDown,
  FiDroplet,
  FiExternalLink,
  FiImage,
  FiInbox,
  FiMail,
  FiMapPin,
  FiTrash2,
  FiTruck,
} from 'react-icons/fi'
import { toast } from 'sonner'
import ActionStatusDonut from '../components/dashboard/ActionStatusDonut'
import KpiSparkCard from '../components/dashboard/KpiSparkCard'
import { useAppData } from '../context/AppDataContext'
import { getNextReportStatus } from '../data/reports'
import { sendMonthlyDigestApi } from '../services/api'
import type { Report, TankerRequest } from '../types'
import './DashboardPage.css'

gsap.registerPlugin(ScrollTrigger)

type UrgentFilter = 'all' | 'critical' | 'pending'

function getShortId(id: string): string {
  const clean = id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
  const suffix = clean.slice(-4) || '0001'
  return `#PA-${suffix}`
}

function getSeverityDotClass(report: Report): string {
  if (report.status === 'Fixed') return 'low'
  if (report.severity === 'Critical' || report.urgencyScore >= 8) return 'critical'
  if (report.severity === 'High' || report.urgencyScore >= 6) return 'high'
  return 'medium'
}

function getStatusPillMeta(report: Report): { label: string; cls: string } {
  if (report.status === 'Fixed') return { label: 'Fixed', cls: 'fixed' }
  if (report.severity === 'Critical' || report.urgencyScore >= 8) {
    return { label: 'Critical', cls: 'critical' }
  }
  if (report.status === 'In progress') {
    return { label: 'In Progress', cls: 'in-progress' }
  }
  if (!report.aiVerified) {
    return { label: 'Pending Review', cls: 'pending-review' }
  }
  return { label: 'Investigating', cls: 'investigating' }
}

function getUrgentBadgeMeta(report: Report): { label: string; cls: string } {
  if (report.severity === 'Critical' || report.urgencyScore >= 8) {
    return { label: 'High Priority', cls: 'high-priority' }
  }
  if (report.status === 'In progress') {
    return { label: 'In Progress', cls: 'in-progress' }
  }
  if (report.severity === 'High' || report.urgencyScore >= 6) {
    return { label: 'Urgent', cls: 'urgent' }
  }
  return { label: 'Scheduled', cls: 'scheduled' }
}

function getTankerProgress(item: TankerRequest): { pct: number; label: string; cls: string } {
  if (item.status === 'Delivered') return { pct: 100, label: 'Delivered', cls: 'delivered' }
  if (item.status === 'Dispatched') return { pct: 68, label: 'En Route', cls: 'dispatched' }
  return { pct: 28, label: 'Loading', cls: 'queued' }
}

function buildSparkTrend(items: { createdAt?: number }[], baseOffset: number, fallback: number[]): number[] {
  if (items.length < 3) return fallback
  const buckets = new Array(7).fill(0)
  const now = Date.now()
  const dayMs = 86_400_000
  items.forEach((item, idx) => {
    const ts = item.createdAt ?? now - (idx % 7) * dayMs
    const daysAgo = Math.min(6, Math.max(0, Math.floor((now - ts) / dayMs)))
    buckets[6 - daysAgo] += 1
  })
  // Cumulative curve blended with wave for clean visual readability
  let running = baseOffset
  return buckets.map((count, i) => {
    running += count + (i % 2 === 0 ? 0.5 : 0.2)
    return running
  })
}

export default function DashboardPage() {
  const {
    reports,
    reportCounts,
    tankerQueue,
    userTankerId,
    pendingTankerCount,
    dispatchedTankerCount,
    updateReportStatus,
    deleteReport,
    cycleTankerStatus,
  } = useAppData()

  const [busy, setBusy] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [urgentFilter, setUrgentFilter] = useState<UrgentFilter>('all')

  const shellRef = useRef<HTMLElement>(null)
  const segWrapRef = useRef<HTMLDivElement>(null)
  const segIndicatorRef = useRef<HTMLSpanElement>(null)
  const urgentListRef = useRef<HTMLDivElement>(null)
  const location = useLocation()

  // Hash scroll highlight (#reports / #tankers)
  useEffect(() => {
    const hash = location.hash.replace('#', '')
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const target = document.getElementById(hash)
    if (!target) return
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        target,
        { scale: 0.985, boxShadow: '0 0 0 3px rgba(31, 122, 140, 0.28)' },
        {
          scale: 1,
          boxShadow: '0 14px 32px rgba(20, 47, 54, 0.045)',
          duration: 0.7,
          ease: 'power2.out',
          clearProps: 'transform,boxShadow',
        },
      )
    })
    return () => mm.revert()
  }, [location.hash])

  // Prioritize reports cleanly
  const prioritized = useMemo(
    () =>
      [...reports].sort(
        (a, b) =>
          Number(a.status === 'Fixed') - Number(b.status === 'Fixed') ||
          b.urgencyScore - a.urgencyScore ||
          b.createdAt - a.createdAt,
      ),
    [reports],
  )

  const criticalCount = useMemo(
    () =>
      reports.filter(
        (r) => r.status !== 'Fixed' && (r.severity === 'Critical' || r.urgencyScore >= 8),
      ).length,
    [reports],
  )

  const urgentCases = useMemo(() => {
    const active = prioritized.filter((r) => r.status !== 'Fixed')
    const filtered = active.filter((r) => {
      if (urgentFilter === 'critical') {
        return r.severity === 'Critical' || r.urgencyScore >= 8
      }
      if (urgentFilter === 'pending') {
        return r.status === 'New' || !r.aiVerified
      }
      return true
    })
    return filtered.slice(0, 5)
  }, [prioritized, urgentFilter])

  const resolutionRate = reportCounts.total
    ? Math.round((reportCounts.fixedCount / reportCounts.total) * 100)
    : 0

  const activeDeliveriesCount = pendingTankerCount + dispatchedTankerCount

  // Sparkline curves derived from live report data (with graceful visual fallbacks)
  const sparkTotal = useMemo(
    () => buildSparkTrend(reports, 1, [2, 3, 5, 4, 7, 6, 9]),
    [reports],
  )
  const sparkActive = useMemo(
    () =>
      buildSparkTrend(
        reports.filter((r) => r.status !== 'Fixed'),
        2,
        [3, 6, 5, 4, 6, 3, 5],
      ),
    [reports],
  )
  const sparkCritical = useMemo(
    () =>
      buildSparkTrend(
        reports.filter((r) => r.status !== 'Fixed' && (r.severity === 'Critical' || r.urgencyScore >= 8)),
        1,
        [3, 4, 2, 7, 3, 5, 4],
      ),
    [reports],
  )
  const sparkResolved = useMemo(
    () =>
      buildSparkTrend(
        reports.filter((r) => r.status === 'Fixed'),
        1,
        [1, 3, 4, 4, 6, 7, 9],
      ),
    [reports],
  )

  // Crazy Choreographed GSAP Master Entrance Timeline + Ambient Floating Orbs
  useEffect(() => {
    const shell = shellRef.current
    if (!shell) return

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Infinite soft caustic background orb drift
        gsap.to('.pd-orb--teal', {
          x: 60,
          y: 40,
          scale: 1.12,
          duration: 11,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })
        gsap.to('.pd-orb--mint', {
          x: -50,
          y: -35,
          scale: 1.15,
          duration: 13,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })
        gsap.to('.pd-orb--sky', {
          x: 45,
          y: -45,
          scale: 1.08,
          duration: 15,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        // Master intro timeline
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

        tl.fromTo(
          '.pd-topbar > *',
          { y: -16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            stagger: 0.08,
            clearProps: 'transform,opacity',
          },
        )
          .fromTo(
            '.pd-kpi-card',
            {
              y: 28,
              opacity: 0,
              scale: 0.94,
              rotationX: 16,
              transformPerspective: 900,
              transformOrigin: 'center bottom',
            },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              rotationX: 0,
              duration: 0.62,
              stagger: 0.075,
              ease: 'back.out(1.4)',
              clearProps: 'transform,opacity',
            },
            '-=0.22',
          )
          .fromTo(
            '.pd-mid-grid .pd-panel',
            { y: 30, opacity: 0, scale: 0.985 },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 0.6,
              stagger: 0.1,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
            '-=0.36',
          )

        // Row 3 ScrollTrigger entrance (runs immediately if already in viewport)
        gsap.fromTo(
          '.pd-bottom-grid .pd-panel',
          { y: 34, opacity: 0, scale: 0.98 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.62,
            stagger: 0.12,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '.pd-bottom-grid',
              start: 'top 94%',
              once: true,
            },
          },
        )

        // Liquid tanker progress bar fill
        gsap.fromTo(
          '.pd-progress-fill',
          { scaleX: 0, transformOrigin: 'left center' },
          {
            scaleX: 1,
            duration: 1.05,
            stagger: 0.1,
            delay: 0.35,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: '#tankers',
              start: 'top 94%',
              once: true,
            },
          },
        )
      })
    }, shell)

    return () => ctx.revert()
  }, [])

  // Staggered row entrance when report data loads
  useEffect(() => {
    const shell = shellRef.current
    if (!shell || prioritized.length === 0) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        shell.querySelectorAll('.pd-row'),
        { x: -12, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.4,
          stagger: 0.045,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        },
      )
    })
    return () => mm.revert()
  }, [prioritized.length])

  // Sliding pill indicator + urgent list re-entry on filter change
  useEffect(() => {
    const wrap = segWrapRef.current
    const indicator = segIndicatorRef.current
    if (!wrap || !indicator) return

    const activeBtn = wrap.querySelector<HTMLButtonElement>(`[data-filter="${urgentFilter}"]`)
    if (!activeBtn) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.to(indicator, {
        x: activeBtn.offsetLeft - 3,
        width: activeBtn.offsetWidth,
        duration: 0.36,
        ease: 'back.out(1.45)',
      })

      if (urgentListRef.current) {
        const items = urgentListRef.current.querySelectorAll('.pd-urgent-item')
        if (items.length) {
          gsap.fromTo(
            items,
            { y: 12, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.34,
              stagger: 0.05,
              ease: 'power2.out',
              clearProps: 'transform,opacity',
            },
          )
        }
      }
    })
    mm.add('(prefers-reduced-motion: reduce)', () => {
      indicator.style.transform = `translateX(${activeBtn.offsetLeft - 3}px)`
      indicator.style.width = `${activeBtn.offsetWidth}px`
    })

    return () => mm.revert()
  }, [urgentFilter, urgentCases.length])

  async function runAction(action: () => Promise<unknown>, successMessage = 'Dashboard updated') {
    setBusy(true)
    try {
      await action()
      toast.success(successMessage)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  function confirmReject(reportId: string, area: string) {
    toast(`Reject report at ${area}?`, {
      description: 'This permanently removes the report from the live map.',
      duration: 6000,
      action: {
        label: 'Confirm Reject',
        onClick: () =>
          void runAction(async () => {
            await deleteReport(reportId)
            setExpandedId((prev) => (prev === reportId ? null : prev))
          }, 'Report rejected and removed'),
      },
      cancel: {
        label: 'Cancel',
        onClick: () => { },
      },
    })
  }

  return (
    <main ref={shellRef} className="pd-shell">
      <div className="pd-ambient" aria-hidden="true">
        <span className="pd-orb pd-orb--teal" />
        <span className="pd-orb pd-orb--mint" />
        <span className="pd-orb pd-orb--sky" />
      </div>

      <div className="pd-container">
        {/* Row 1: 4 Animated Sparkline KPI Cards */}
        <section className="pd-kpi-grid" aria-label="Key water telemetry metrics">
          <KpiSparkCard
            label="Total Water Reports"
            value={reportCounts.total}
            subtext={`${reportCounts.activeCount} active in Karachi`}
            tone="teal"
            icon={<FiDroplet />}
            sparkPoints={sparkTotal}
            delay={0}
          />
          <KpiSparkCard
            label="Active Leakages"
            value={reportCounts.activeCount}
            subtext={`${reportCounts.inProgressCount} in progress`}
            tone="sky"
            icon={<FiAlertTriangle />}
            sparkPoints={sparkActive}
            delay={0.07}
          />
          <KpiSparkCard
            label="Urgent Actions Pending"
            value={criticalCount}
            subtext={criticalCount > 0 ? 'Critical priority' : 'All clear right now'}
            tone="coral"
            icon={<FiAlertCircle />}
            sparkPoints={sparkCritical}
            delay={0.14}
          />
          <KpiSparkCard
            label="Resolved Incidents"
            value={reportCounts.fixedCount}
            subtext={`${resolutionRate}% resolution rate`}
            tone="emerald"
            icon={<FiCheckCircle />}
            sparkPoints={sparkResolved}
            delay={0.21}
          />
        </section>

        {/* Row 2: Report Queue + Urgent Actions */}
        <div className="pd-mid-grid">
          <section id="reports" className="pd-panel" style={{ scrollMarginTop: 88 }}>
            <div className="pd-panel-head">
              <div className="pd-panel-title-wrap">
                <h2 className="pd-panel-title">Report Queue</h2>
                <span className="pd-count-pill">
                  ({reportCounts.activeCount} pending)
                </span>
              </div>
              <Link to="/map" className="pd-map-pill">
                <FiMapPin aria-hidden="true" />
                Show in Map
              </Link>
            </div>

            {prioritized.length === 0 ? (
              <div className="pd-empty">
                <span className="pd-empty-icon"><FiInbox aria-hidden="true" /></span>
                <strong>No reports yet</strong>
                <span>New citizen water reports will stream here in real time.</span>
              </div>
            ) : (
              <div className="pd-table-wrap">
                <table className="pd-table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Description</th>
                      <th scope="col">Status</th>
                      <th scope="col">ID / Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prioritized.slice(0, 8).map((report) => {
                      const dotCls = getSeverityDotClass(report)
                      const pill = getStatusPillMeta(report)
                      const isExpanded = expandedId === report.id
                      return (
                        <Fragment key={report.id}>
                          <tr
                            className={`pd-row ${isExpanded ? 'is-expanded' : ''}`}
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setExpandedId((prev) => (prev === report.id ? null : report.id))
                            }
                          >
                            <td>
                              <span className="pd-row-name">
                                <span className={`pd-row-dot ${dotCls}`} aria-hidden="true" />
                                {report.area}
                              </span>
                            </td>
                            <td className="pd-row-desc" title={report.description}>
                              {report.description || report.type}
                            </td>
                            <td>
                              <span className={`pd-pill ${pill.cls}`}>{pill.label}</span>
                            </td>
                            <td className="pd-row-id">
                              <span className="pd-row-id-inner">
                                {getShortId(report.id)}
                                <FiChevronDown className="pd-row-chevron" aria-hidden="true" />
                              </span>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="pd-detail-row">
                              <td colSpan={4}>
                                <div className="pd-detail-panel">
                                  <p className="pd-detail-text">
                                    <strong>{report.type}:</strong> {report.description}
                                  </p>
                                  <div className="pd-detail-meta">
                                    <span>Severity: <strong>{report.severity}</strong></span>
                                    <span>
                                      AI Triage:{' '}
                                      <strong>
                                        {report.aiVerified ? `${report.urgencyScore}/10` : 'Pending'}
                                      </strong>
                                    </span>
                                    {report.reporterName && (
                                      <span>Reporter: <strong>{report.reporterName}</strong></span>
                                    )}
                                    {report.recommendedAction && (
                                      <span>Action: <strong>{report.recommendedAction}</strong></span>
                                    )}
                                  </div>
                                  <div className="pd-detail-actions">
                                    <div className="pd-detail-links">
                                      <Link to="/map" state={{ selectedReportId: report.id }}>
                                        <FiExternalLink aria-hidden="true" />
                                        Show on map
                                      </Link>
                                      {report.photoUrl && (
                                        <a href={report.photoUrl} target="_blank" rel="noreferrer">
                                          <FiImage aria-hidden="true" />
                                          View photo
                                        </a>
                                      )}
                                    </div>
                                    <div className="pd-detail-btns">
                                      {report.status !== 'Fixed' && (
                                        <button
                                          type="button"
                                          className="pd-btn-sm primary"
                                          disabled={busy}
                                          onClick={(e) => {
                                            e.stopPropagation()
                                            void runAction(
                                              () => updateReportStatus(report.id),
                                              `Marked as ${getNextReportStatus(report.status)}`,
                                            )
                                          }}
                                        >
                                          <FiCheck aria-hidden="true" />
                                          Mark {getNextReportStatus(report.status)}
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        className="pd-btn-sm danger"
                                        disabled={busy}
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          confirmReject(report.id, report.area)
                                        }}
                                      >
                                        <FiTrash2 aria-hidden="true" />
                                        Reject
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="pd-panel">
            <div className="pd-panel-head">
              <h2 className="pd-panel-title">Urgent Actions</h2>
              <div className="pd-filter-group">
                <span className="pd-filter-label">Status:</span>
                <div ref={segWrapRef} className="pd-segmented" role="tablist" aria-label="Filter urgent actions">
                  <span ref={segIndicatorRef} className="pd-segmented-indicator" aria-hidden="true" />
                  {(['all', 'critical', 'pending'] as UrgentFilter[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      data-filter={key}
                      aria-selected={urgentFilter === key}
                      className={`pd-segmented-btn ${urgentFilter === key ? 'active' : ''}`}
                      onClick={() => setUrgentFilter(key)}
                    >
                      {key === 'all' ? 'All' : key === 'critical' ? 'Critical' : 'Pending'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pd-urgent-header" aria-hidden="true">
              <span>Name</span>
              <span>Status</span>
              <span>Priority / AI</span>
            </div>

            {urgentCases.length === 0 ? (
              <div className="pd-empty">
                <span className="pd-empty-icon"><FiCheckCircle aria-hidden="true" /></span>
                <strong>No matching urgent actions</strong>
                <span>Switch filters or wait for new incoming reports.</span>
              </div>
            ) : (
              <div ref={urgentListRef} className="pd-urgent-list">
                {urgentCases.map((report) => {
                  const badge = getUrgentBadgeMeta(report)
                  return (
                    <Link
                      key={report.id}
                      to="/map"
                      state={{ selectedReportId: report.id }}
                      className="pd-urgent-item"
                    >
                      <div className="pd-urgent-info">
                        <strong>{report.type} — {report.area}</strong>
                        <p>{report.aiReasoning || report.description}</p>
                      </div>
                      <div className="pd-urgent-status-cell">
                        <span className={`pd-pill ${badge.cls}`}>{badge.label}</span>
                      </div>
                      <span className="pd-urgent-meta">
                        {report.aiVerified ? `AI ${report.urgencyScore}/10` : 'Pending'}
                      </span>
                    </Link>
                  )
                })}
              </div>
            )}
          </section>
        </div>

        {/* Row 3: Current Delivery Queue + Action Status Donut */}
        <div className="pd-bottom-grid">
          <section id="tankers" className="pd-panel" style={{ scrollMarginTop: 88 }}>
            <div className="pd-panel-head">
              <div className="pd-panel-title-wrap">
                <h2 className="pd-panel-title">Current Delivery Queue</h2>
                <span className="pd-count-pill">
                  {activeDeliveriesCount} active {activeDeliveriesCount === 1 ? 'delivery' : 'deliveries'}
                </span>
              </div>
              <Link to="/queue" className="pd-map-pill">
                <FiTruck aria-hidden="true" />
                Full Queue
              </Link>
            </div>

            {tankerQueue.length === 0 ? (
              <div className="pd-empty">
                <span className="pd-empty-icon"><FiTruck aria-hidden="true" /></span>
                <strong>No tanker requests in queue</strong>
                <span>When residents request water tankers, live dispatch bars appear here.</span>
              </div>
            ) : (
              <div className="pd-table-wrap">
                <table className="pd-table">
                  <thead>
                    <tr>
                      <th scope="col">Delivery / Resident</th>
                      <th scope="col">Destination</th>
                      <th scope="col">Volume</th>
                      <th scope="col">Status &amp; Progress</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tankerQueue.slice(0, 6).map((item) => {
                      const prog = getTankerProgress(item)
                      const isYou = item.id === userTankerId
                      return (
                        <tr key={item.id} className="pd-row">
                          <td>
                            <span className="pd-row-name">
                              {item.queuePosition ? `Route #${item.queuePosition}: ` : ''}
                              {item.name}
                              {isYou ? ' (You)' : ''}
                            </span>
                          </td>
                          <td className="pd-row-desc" title={item.address}>
                            {item.area}
                          </td>
                          <td style={{ whiteSpace: 'nowrap', fontWeight: 600, color: 'var(--ink)' }}>
                            {item.size.toLocaleString()} gal
                          </td>
                          <td className="pd-delivery-progress-cell">
                            <div className="pd-progress-meta">
                              <span className="pd-progress-label">{prog.label}</span>
                              {item.status !== 'Delivered' ? (
                                <button
                                  type="button"
                                  className="pd-tanker-action-btn"
                                  disabled={busy}
                                  onClick={() =>
                                    void runAction(
                                      () => cycleTankerStatus(item.id),
                                      `Tanker status updated for ${item.area}`,
                                    )
                                  }
                                >
                                  {item.status === 'Queued' ? 'Dispatch' : 'Deliver'}
                                </button>
                              ) : (
                                <span className="pd-progress-pct">{prog.pct}%</span>
                              )}
                            </div>
                            <div className="pd-progress-track">
                              <div
                                className={`pd-progress-fill ${prog.cls}`}
                                style={{ width: `${prog.pct}%` }}
                              />
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="pd-panel">
            <div className="pd-panel-head" style={{ marginBlockEnd: 10 }}>
              <div>
                <h2 className="pd-panel-title">Action Status</h2>
                <p className="pd-panel-sub">Resolution Progress</p>
              </div>
              <button
                type="button"
                className="pd-map-pill"
                disabled={busy}
                onClick={() =>
                  void (async () => {
                    setBusy(true)
                    try {
                      const res = await sendMonthlyDigestApi()
                      if (res.data.sent) {
                        toast.success(res.message)
                      } else {
                        toast.info(res.message)
                      }
                    } catch (error) {
                      toast.error(error instanceof Error ? error.message : 'Failed to send digest')
                    } finally {
                      setBusy(false)
                    }
                  })()
                }
              >
                <FiMail aria-hidden="true" />
                Email Monthly Report
              </button>
            </div>

            <ActionStatusDonut
              newCount={reportCounts.newCount}
              inProgressCount={reportCounts.inProgressCount}
              fixedCount={reportCounts.fixedCount}
            />
          </section>
        </div>
      </div>
    </main>
  )
}
