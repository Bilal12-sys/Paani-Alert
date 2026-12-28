import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiClock, FiMapPin, FiTruck, FiX } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { getNextReportStatus } from '../data/reports'
import type { Report } from '../types'
import StatusBadge from './StatusBadge'

interface ReportDetailsDialogProps {
  report: Report | null
  onClose: () => void
  onUpdateStatus: (report: Report) => void
}

export default function ReportDetailsDialog({
  report,
  onClose,
  onUpdateStatus,
}: ReportDetailsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const { user, isAdmin } = useAuth()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (report && !dialog.open) {
      dialog.showModal()
    } else if (!report && dialog.open) {
      dialog.close()
    }
  }, [report])

  const nextStatus = report ? getNextReportStatus(report.status) : 'In progress'
  const isReporter = Boolean(user && report?.reporterId && report.reporterId === user.id)
  const canUpdate = report
    ? report.status === 'Fixed'
      ? isAdmin || isReporter
      : isAdmin
    : false

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="report-details-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          event.currentTarget.close()
        }
      }}
    >
      {report && (
        <div className="dialog-inner">
          <div className="dialog-header">
            <div>
              <StatusBadge status={report.status} prefix="STATUS" />
              <h2 id="report-details-title" style={{ marginTop: 10 }}>
                {report.area}
              </h2>
              <p className="dialog-subtitle">
                {report.type} · {report.title}
              </p>
            </div>
            <button
              type="button"
              className="dialog-close-btn"
              aria-label="Close details"
              autoFocus
              onClick={() => dialogRef.current?.close()}
            >
              <FiX aria-hidden="true" />
            </button>
          </div>

          {report.photoUrl && (
            <img
              src={report.photoUrl}
              alt={`${report.type} reported at ${report.area}`}
              className="dialog-hero-img"
            />
          )}

          <div
            className={`urgency-banner ${report.severity.toLowerCase()}`}
            style={{ marginBlock: 0 }}
          >
            <div className="urgency-score">{report.aiVerified ? report.urgencyScore + '/10' : '—'}</div>
            <div className="urgency-meta">
              <strong>{report.severity} Priority</strong>
              <span>{report.description || report.type}</span>
            </div>
          </div>

          <div className="dialog-meta-grid">
            <div className="dialog-meta-item">
              <span>Reported</span>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <FiClock size={12} aria-hidden="true" />
                {report.time}
              </strong>
            </div>
            <div className="dialog-meta-item">
              <span>Coordinates</span>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <FiMapPin size={12} aria-hidden="true" />
                {report.lat.toFixed(4)}° N, {report.lng.toFixed(4)}° E
              </strong>
            </div>
          </div>

          <div className="ai-info-block" style={{ marginBlockEnd: 0 }}>
            <h3>Report details</h3>
            <p>{report.description}</p>
            <p style={{ marginTop: 6 }}>
              <strong>Suggested response:</strong> {report.recommendedAction}
            </p>
          </div>

          <div className="dialog-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                dialogRef.current?.close()
                navigate('/queue')
              }}
            >
              <FiTruck aria-hidden="true" />
              Request Tanker
            </button>
            {canUpdate && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onUpdateStatus(report)}
              >
                {report.status === 'Fixed' ? 'Still broken (reopen)' : `Mark as ${nextStatus}`}
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  )
}
