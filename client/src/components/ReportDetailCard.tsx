import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { FiDroplet, FiX } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { getNextReportStatus } from '../data/reports'
import type { Report } from '../types'
import StatusBadge from './StatusBadge'

interface ReportDetailCardProps {
  report: Report
  onClose: () => void
  onUpdateStatus: (report: Report) => void
  onViewDetails: (report: Report) => void
}

export default function ReportDetailCard({
  report,
  onClose,
  onUpdateStatus,
  onViewDetails,
}: ReportDetailCardProps) {
  const cardRef = useRef<HTMLElement>(null)
  const { user, isAdmin } = useAuth()
  const nextStatus = getNextReportStatus(report.status)
  const nextClass =
    nextStatus === 'Fixed' ? 'to-fixed' : nextStatus === 'New' ? 'to-new' : ''
  const isReporter = Boolean(user && report.reporterId && report.reporterId === user.id)
  const canUpdate =
    report.status === 'Fixed' ? isAdmin || isReporter : isAdmin
  const actionLabel = report.status === 'Fixed' ? 'Still broken' : nextStatus

  useEffect(() => {
    const el = cardRef.current
    if (!el) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        el,
        { y: 26, opacity: 0, scale: 0.94 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.38,
          ease: 'back.out(1.45)',
          clearProps: 'transform,opacity',
        },
      )
    })

    return () => mm.revert()
  }, [report.id])

  return (
    <article
      ref={cardRef}
      className="map-detail-card"
      aria-label={`Selected report: ${report.area}`}
    >
      <div className="detail-card-head">
        <div>
          <h2 className="detail-card-title">{report.area}</h2>
          <p className="detail-card-type">{report.type}</p>
        </div>
        <div className="detail-card-head-right">
          <StatusBadge status={report.status} prefix="STATUS" />
          <button
            type="button"
            className="detail-close-btn"
            aria-label="Close report card"
            onClick={onClose}
          >
            <FiX aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={`urgency-banner ${report.severity.toLowerCase()}`}>
        <div className="urgency-score">{report.aiVerified ? report.urgencyScore + '/10' : '—'}</div>
        <div className="urgency-meta">
          <strong>{report.severity}</strong>
          <span>{report.photoUrl ? 'Photo attached' : 'Community report'}</span>
        </div>
      </div>

      <div className="detail-card-body">
        {report.photoUrl ? (
          <img
            src={report.photoUrl}
            alt={`${report.type} in ${report.area}`}
            className="detail-thumb"
          />
        ) : (
          <div className="detail-thumb-placeholder" aria-label="No photo uploaded">
            <FiDroplet aria-hidden="true" />
            <span>No photo</span>
          </div>
        )}
        <div>
          <p className="detail-desc">{report.description}</p>
        </div>
      </div>

      <div className="detail-card-actions">
        {canUpdate ? (
          <div className="detail-status-group">
            <span>{report.status === 'Fixed' ? 'Check fix:' : 'Update Status:'}</span>
            <button
              type="button"
              className={`status-action-btn ${nextClass}`}
              onClick={() => onUpdateStatus(report)}
            >
              {actionLabel}
            </button>
          </div>
        ) : (
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>
            {report.status === 'Fixed' ? 'Fixed' : 'Water team updates status'}
          </span>
        )}
        <button
          type="button"
          className="btn-secondary"
          onClick={() => onViewDetails(report)}
        >
          View Full Details
        </button>
      </div>
    </article>
  )
}
