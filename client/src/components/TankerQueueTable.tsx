import { FiInbox } from 'react-icons/fi'
import type { TankerRequest } from '../types'
import StatusBadge from './StatusBadge'

interface TankerQueueTableProps {
  items: TankerRequest[]
  userTankerId: string | null
  onCycleStatus: (item: TankerRequest) => void
  canManage?: boolean
}

export default function TankerQueueTable({
  items,
  userTankerId,
  onCycleStatus,
  canManage = false,
}: TankerQueueTableProps) {
  if (items.length === 0) {
    return (
      <section className="surface-card empty-state-card" aria-label="Empty delivery queue">
        <span className="empty-icon-circle lg">
          <FiInbox aria-hidden="true" />
        </span>
        <h3>No tanker requests in queue</h3>
        <p>When residents submit a request, their position and live status will appear here.</p>
      </section>
    )
  }

  return (
    <section className="surface-card" aria-label="Live tanker delivery queue">
      <div className="table-wrapper" tabIndex={0} role="region" aria-label="Current delivery queue">
        <table className="queue-table">
          <caption>
            {canManage
              ? 'Current Delivery Queue (Use buttons to dispatch or mark delivered)'
              : 'Current Delivery Queue'}
          </caption>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Resident</th>
              <th scope="col">Area</th>
              <th scope="col">Volume</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const isYou = item.id === userTankerId
              return (
                <tr key={item.id} className={isYou ? 'is-you' : ''}>
                  <th scope="row">
                    {item.queuePosition ? `#${item.queuePosition}` : '—'}
                  </th>
                  <td data-label="Resident">
                    {item.name} {isYou ? '(You)' : ''}
                  </td>
                  <td data-label="Area">{item.area}</td>
                  <td data-label="Volume">{item.size.toLocaleString()} gal</td>
                  <td data-label="Status">
                    {canManage && item.status !== 'Delivered' ? (
                      <button
                        type="button"
                        className="queue-status-btn"
                        title={
                          item.status === 'Queued'
                            ? 'Mark dispatched'
                            : 'Mark delivered'
                        }
                        onClick={() => onCycleStatus(item)}
                      >
                        <StatusBadge status={item.status} />
                        <span className="queue-action-label">
                          {item.status === 'Queued' ? 'Dispatch' : 'Deliver'}
                        </span>
                      </button>
                    ) : (
                      <StatusBadge status={item.status} />
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
