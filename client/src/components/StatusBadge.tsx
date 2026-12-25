import type { ReportStatus, TankerStatus } from '../types'

type AnyStatus = ReportStatus | TankerStatus

interface StatusBadgeProps {
  status: AnyStatus
  prefix?: string
}

export default function StatusBadge({ status, prefix }: StatusBadgeProps) {
  const modifier = status.toLowerCase().replace(/\s+/g, '-')

  return (
    <span className={`status-badge ${modifier}`}>
      <span className="status-badge-dot" aria-hidden="true" />
      {prefix ? `${prefix}: ${status}` : status}
    </span>
  )
}
