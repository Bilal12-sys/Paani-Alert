import { useState } from 'react'
import { FiChevronLeft } from 'react-icons/fi'
import type { ReportStatus } from '../types'

interface MapFilterBarProps {
  counts: {
    total: number
    newCount: number
    inProgressCount: number
    fixedCount: number
  }
  statusFilter: 'All' | ReportStatus
  onStatusFilter: (value: 'All' | ReportStatus) => void
}

export default function MapFilterBar({
  counts,
  statusFilter,
  onStatusFilter,
}: MapFilterBarProps) {
  const [expanded, setExpanded] = useState(false)

  const handleSelect = (next: 'All' | ReportStatus) => {
    onStatusFilter(statusFilter === next && next !== 'All' ? 'All' : next)
  }

  return (
    <div
      className={`map-filter-dock ${expanded ? 'expanded' : ''}`}
      role="toolbar"
      aria-label="Filter water reports"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      <div className="map-filter-drawer" aria-hidden={!expanded}>
        <button
          type="button"
          tabIndex={0}
          aria-pressed={statusFilter === 'New'}
          className={`filter-pill new ${statusFilter === 'New' ? 'active' : ''}`}
          onClick={() => handleSelect('New')}
        >
          New: {counts.newCount}
        </button>

        <button
          type="button"
          tabIndex={0}
          aria-pressed={statusFilter === 'In progress'}
          className={`filter-pill progress ${statusFilter === 'In progress' ? 'active' : ''}`}
          onClick={() => handleSelect('In progress')}
        >
          In Progress: {counts.inProgressCount}
        </button>

        <button
          type="button"
          tabIndex={0}
          aria-pressed={statusFilter === 'Fixed'}
          className={`filter-pill fixed ${statusFilter === 'Fixed' ? 'active' : ''}`}
          onClick={() => handleSelect('Fixed')}
        >
          Fixed: {counts.fixedCount}
        </button>
      </div>

      <button
        type="button"
        aria-expanded={expanded}
        aria-pressed={statusFilter === 'All'}
        className={`filter-pill all filter-toggle-btn ${statusFilter === 'All' ? 'active' : ''}`}
        onClick={() => {
          if (expanded) {
            onStatusFilter('All')
          }
          setExpanded((prev) => !prev)
        }}
      >
        <FiChevronLeft className={`filter-toggle-icon ${expanded ? 'open' : ''}`} aria-hidden="true" />
        All Reports: {counts.total}
      </button>
    </div>
  )
}
