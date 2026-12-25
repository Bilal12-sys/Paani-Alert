import { FiPlus } from 'react-icons/fi'

interface MapLegendProps {
  showCta?: boolean
  onReportClick: () => void
}

export default function MapLegend({ showCta = true, onReportClick }: MapLegendProps) {
  return (
    <div className="map-bottom-right">
      <aside className="legend-card" aria-label="Map marker legend">
        <div className="legend-item">
          <span className="legend-dot new" aria-hidden="true" />
          New Leak / Flood
        </div>
        <div className="legend-item">
          <span className="legend-dot progress" aria-hidden="true" />
          In Progress
        </div>
        <div className="legend-item">
          <span className="legend-dot fixed" aria-hidden="true" />
          Fixed / Resolved
        </div>
      </aside>

      {showCta && (
        <button type="button" className="btn-primary map-report-cta" onClick={onReportClick}>
          <FiPlus aria-hidden="true" />
          Report New Issue
        </button>
      )}
    </div>
  )
}
