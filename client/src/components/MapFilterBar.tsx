import type { IssueType, ReportStatus } from '../types'

interface MapFilterBarProps {
  counts: {
    total: number
    newCount: number
    inProgressCount: number
    fixedCount: number
  }
  statusFilter: 'All' | ReportStatus
  typeFilter: 'All' | IssueType
  onStatusFilter: (value: 'All' | ReportStatus) => void
  onTypeFilter: (value: 'All' | IssueType) => void
}

export default function MapFilterBar({
  counts,
  statusFilter,
  typeFilter,
  onStatusFilter,
  onTypeFilter,
}: MapFilterBarProps) {
  const toggleType = (category: IssueType) => {
    onTypeFilter(typeFilter === category ? 'All' : category)
  }

  return (
    <div className="map-filter-bar" role="toolbar" aria-label="Filter water reports">
      <button
        type="button"
        aria-pressed={statusFilter === 'All' && typeFilter === 'All'}
        className={`filter-pill all ${statusFilter === 'All' && typeFilter === 'All' ? 'active' : ''}`}
        onClick={() => {
          onStatusFilter('All')
          onTypeFilter('All')
        }}
      >
        All Reports: {counts.total}
      </button>

      <button
        type="button"
        aria-pressed={statusFilter === 'New'}
        className={`filter-pill new ${statusFilter === 'New' ? 'active' : ''}`}
        onClick={() => onStatusFilter(statusFilter === 'New' ? 'All' : 'New')}
      >
        New: {counts.newCount}
      </button>

      <button
        type="button"
        aria-pressed={statusFilter === 'In progress'}
        className={`filter-pill progress ${statusFilter === 'In progress' ? 'active' : ''}`}
        onClick={() => onStatusFilter(statusFilter === 'In progress' ? 'All' : 'In progress')}
      >
        In Progress: {counts.inProgressCount}
      </button>

      <button
        type="button"
        aria-pressed={statusFilter === 'Fixed'}
        className={`filter-pill fixed ${statusFilter === 'Fixed' ? 'active' : ''}`}
        onClick={() => onStatusFilter(statusFilter === 'Fixed' ? 'All' : 'Fixed')}
      >
        Fixed: {counts.fixedCount}
      </button>

      <span className="filter-divider" aria-hidden="true" />

      <button
        type="button"
        aria-pressed={typeFilter === 'Water leak'}
        className={`filter-pill category ${typeFilter === 'Water leak' ? 'active' : ''}`}
        onClick={() => toggleType('Water leak')}
      >
        Water Leaks
      </button>

      <button
        type="button"
        aria-pressed={typeFilter === 'Flooded street'}
        className={`filter-pill category ${typeFilter === 'Flooded street' ? 'active' : ''}`}
        onClick={() => toggleType('Flooded street')}
      >
        Flooded Streets
      </button>
    </div>
  )
}
