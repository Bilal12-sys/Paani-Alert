interface QuickStatsCardProps {
  activeReports: number
  pendingTankers: number
  resolvedCount: number
}

export default function QuickStatsCard({
  activeReports,
  pendingTankers,
  resolvedCount,
}: QuickStatsCardProps) {
  return (
    <aside className="quick-stats-card" aria-label="Quick stats">
      <h2 className="quick-stats-title">Quick Stats</h2>
      <div className="quick-stats-list">
        <div className="quick-stats-row">
          <span>Active Reports:</span>
          <strong>{activeReports}</strong>
        </div>
        <div className="quick-stats-row">
          <span>Pending Tanker Requests:</span>
          <strong>{pendingTankers}</strong>
        </div>
        <div className="quick-stats-row">
          <span>Resolved (24h):</span>
          <strong>{resolvedCount}</strong>
        </div>
      </div>
    </aside>
  )
}
