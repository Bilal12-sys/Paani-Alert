import { FiCheck, FiClock, FiTruck } from 'react-icons/fi'
import type { TankerRequest } from '../types'

interface TankerStatusCardProps {
  request: TankerRequest | undefined
  position: number
}

export default function TankerStatusCard({ request, position }: TankerStatusCardProps) {
  if (!request) {
    return (
      <section className="queue-hero-card empty-queue-hero" aria-label="No active tanker request">
        <div className="queue-hero-eyebrow">Your Current Queue Status</div>
        <div className="empty-inline-row">
          <span className="empty-icon-circle">
            <FiTruck aria-hidden="true" />
          </span>
          <div>
            <strong>No Active Request Yet</strong>
            <p>
              Submit the form to claim a spot in the live delivery queue and track dispatch steps.
            </p>
          </div>
        </div>
      </section>
    )
  }

  const isDelivered = request.status === 'Delivered'
  const isDispatched = request.status === 'Dispatched' || isDelivered
  const isQueued = request.status === 'Queued' || isDispatched
  const waitHours = position > 0 ? Math.max(0.4, (position - 1) * 0.65).toFixed(1) : '0.0'

  return (
    <section className="queue-hero-card" aria-label="Your current tanker queue status">
      <div className="queue-hero-eyebrow">Your Current Queue Status</div>

      <div className="queue-hero-grid">
        <div>
          <span className="queue-spot-number">
            {isDelivered ? 'Done' : isDispatched ? 'Out' : `#${position}`}
          </span>
          <span className="queue-spot-label">
            {isDelivered ? 'Delivered' : isDispatched ? 'Dispatched' : 'in Queue'}
          </span>
        </div>

        <ul className="step-checklist" style={{ margin: 0 }}>
          <li className="done">
            <span className="step-icon">
              <FiCheck size={11} aria-hidden="true" />
            </span>
            Request Received · {request.requestedAt}
          </li>
          <li className={isQueued ? 'done' : 'active'}>
            <span className="step-icon">
              {isQueued ? <FiCheck size={11} aria-hidden="true" /> : '•'}
            </span>
            {position > 0
              ? `You are number ${position} in your ${request.area} queue`
              : 'Verified & Queued'}
          </li>
          <li className={isDispatched ? 'done' : 'active'}>
            <span className="step-icon">
              {isDispatched ? <FiCheck size={11} aria-hidden="true" /> : '•'}
            </span>
            Tanker Dispatched · {isDispatched ? 'On the way' : 'Pending'}
          </li>
          <li className={isDelivered ? 'done' : ''}>
            <span className="step-icon">
              {isDelivered ? <FiCheck size={11} aria-hidden="true" /> : ''}
            </span>
            Delivered
          </li>
        </ul>
      </div>

      <div className="wait-chip">
        <FiClock aria-hidden="true" />
        {isDelivered
          ? `Completed · ${request.size.toLocaleString()} gal Tanker`
          : isDispatched
            ? `In Transit · ${request.size.toLocaleString()} gal Tanker`
            : `Estimated Wait: ~${waitHours} Hours · ${request.size.toLocaleString()} gal Tanker`}
      </div>
    </section>
  )
}
