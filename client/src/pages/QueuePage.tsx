import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiCheck, FiTruck } from 'react-icons/fi'
import { toast } from 'sonner'
import TankerQueueTable from '../components/TankerQueueTable'
import TankerStatusCard from '../components/TankerStatusCard'
import PlaceSearchField from '../components/PlaceSearchField'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import { usePageMotion } from '../hooks/usePageMotion'
import type { TankerRequest, TankerSize } from '../types'

const TANKER_SIZES: { value: TankerSize; label: string; subtitle: string }[] = [
  { value: 1000, label: '1,000 gal', subtitle: 'Standard Household' },
  { value: 2000, label: '2,000 gal', subtitle: 'Medium Family / Residential' },
  { value: 3000, label: '3,000 gal', subtitle: 'Large Residential / Commercial' },
]

export default function QueuePage() {
  const pageRef = useRef<HTMLElement>(null)
  const {
    tankerQueue,
    userTankerId,
    addTankerRequest,
    cycleTankerStatus,
    pendingTankerCount,
    dispatchedTankerCount,
  } = useAppData()
  const { user, isAuthenticated, isAdmin } = useAuth()
  const navigate = useNavigate()

  usePageMotion(pageRef)

  const [name, setName] = useState(user?.name || '')
  const [area, setArea] = useState('Karachi, Pakistan')
  const [address, setAddress] = useState('')
  const [size, setSize] = useState<TankerSize>(2000)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const userRequest = tankerQueue.find((item) => item.id === userTankerId)
  const userPosition = userRequest?.queuePosition ?? 0
  const avgWait = pendingTankerCount > 0 ? `${(pendingTankerCount * 0.65).toFixed(1)} hrs` : '—'

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!isAuthenticated) {
      toast.info('Please sign in to request a water tanker.')
      navigate('/auth', { state: { from: '/queue' } })
      return
    }
    if (!name.trim() || !address.trim()) {
      toast.error('Please enter your name and delivery address.')
      return
    }

    setIsSubmitting(true)
    try {
      const created = await addTankerRequest({ name, area, address, size })
      setName('')
      setAddress('')
      toast.success(
        `${created.name}, you joined the queue at position #${created.queuePosition ?? 1}!`,
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to submit tanker request.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCycleStatus = async (item: TankerRequest) => {
    try {
      const updated = await cycleTankerStatus(item.id)
      if (updated) {
        toast.info(`${updated.name}'s tanker updated to ${updated.status}`)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update tanker status.')
    }
  }

  return (
    <main ref={pageRef} className="page-container">
      <div className="two-col-layout even">
        <div className="stack-col" data-animate>
          <form className="surface-card form-stack" onSubmit={handleSubmit}>
            {!isAuthenticated && (
              <div className="auth-prompt-banner">
                Sign in to claim a spot in the tanker queue.{' '}
                <Link to="/auth" state={{ from: '/queue' }}>
                  Sign in / Sign up
                </Link>
              </div>
            )}
            <label className="field-label">
              Full Name
              <input
                className="field-input"
                required
                placeholder="Enter your full name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>

            <PlaceSearchField
              label="Area / Neighborhood (any location)"
              value={area}
              onChange={setArea}
              placeholder="Search any city, neighborhood, or landmark"
              onSelect={(place) => {
                setArea(place.label)
                if (!address) setAddress(place.label)
              }}
            />

            <label className="field-label">
              Delivery Address
              <input
                className="field-input"
                required
                placeholder="House B-42, Street 7, near Expo Centre"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
              />
            </label>

            <div>
              <h2 className="card-section-title">Tanker Size Selection</h2>
              <div className="option-grid-3">
                {TANKER_SIZES.map((option) => {
                  const selected = size === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={`select-card vertical ${selected ? 'selected' : ''}`}
                      onClick={() => setSize(option.value)}
                    >
                      {selected && (
                        <span className="select-card-check" aria-hidden="true">
                          <FiCheck />
                        </span>
                      )}
                      <span className="select-card-icon">
                        <FiTruck aria-hidden="true" />
                      </span>
                      <span className="select-card-content">
                        <strong>{option.label}</strong>
                        <span>{option.subtitle}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--muted)' }}>
              Estimated arrival is calculated dynamically from your queue position.
            </p>

            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting}
              style={{ inlineSize: '100%', paddingBlock: 13 }}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Request & Join Queue'}
            </button>
          </form>
        </div>

        <div className="stack-col" data-animate>
          <header className="page-header" style={{ marginBlockEnd: 6 }}>
            <h2 style={{ margin: '12px 0 8px', fontSize: 'clamp(26px, 3.6vw, 38px)', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.1 }}>Live Tanker Queue</h2>
            <p>Transparent delivery ordering across local Karachi dispatch hubs.</p>
          </header>

          <TankerStatusCard request={userRequest} position={userPosition} />

          <div className="kpi-row">
            <div className="kpi-card" data-animate-card>
              <span>Active Requests</span>
              <strong>{pendingTankerCount} Pending</strong>
            </div>
            <div className="kpi-card" data-animate-card>
              <span>Dispatched Today</span>
              <strong>{dispatchedTankerCount} Tankers</strong>
            </div>
            <div className="kpi-card" data-animate-card>
              <span>Average Wait Time</span>
              <strong>{avgWait}</strong>
            </div>
          </div>

          <TankerQueueTable
            items={tankerQueue}
            userTankerId={userTankerId}
            canManage={isAdmin}
            onCycleStatus={handleCycleStatus}
          />
        </div>
      </div>
    </main>
  )
}
