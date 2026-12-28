import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import {
  FiAlertTriangle,
  FiCamera,
  FiCheck,
  FiFileText,
  FiInfo,
  FiLock,
  FiLogOut,
  FiMail,
  FiMapPin,
  FiPhone,
  FiSun,
} from 'react-icons/fi'
import { toast } from 'sonner'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import './ProfilePage.css'

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export default function ProfilePage() {
  const { user, updateProfile, logout } = useAuth()
  const { reports } = useAppData()
  const navigate = useNavigate()
  const pageRef = useRef<HTMLElement>(null)

  const [phone, setPhone] = useState(user?.phone || '')
  const [liveIn, setLiveIn] = useState('Karachi, Pakistan')
  const [savingPhone, setSavingPhone] = useState(false)
  const [themeMode, setThemeMode] = useState<'white' | 'mist'>('white')

  useEffect(() => {
    setPhone(user?.phone || '')
  }, [user?.id, user?.phone])

  useEffect(() => {
    const el = pageRef.current
    if (!el) return
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.profile-hero, .profile-info-row > *, .profile-lower-grid > *',
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.52,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
        )
      })
    }, el)
    return () => ctx.revert()
  }, [])

  const myReports = useMemo(() => {
    if (!user) return []
    return reports.filter((r) => r.reporterId === user.id)
  }, [reports, user])

  const metrics = useMemo(() => {
    const reported = myReports.length
    const inProgress = myReports.filter((r) => r.status === 'In progress').length
    const fixed = myReports.filter((r) => r.status === 'Fixed').length
    return { reported, inProgress, fixed }
  }, [myReports])

  const activityLogs = useMemo(() => {
    return [...myReports]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 6)
  }, [myReports])

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Please pick an image smaller than 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = async () => {
      const dataUrl = String(reader.result || '')
      try {
        await updateProfile({ avatarUrl: dataUrl })
        toast.success('Profile photo saved to your account')
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to save photo')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSavePhone = async () => {
    setSavingPhone(true)
    try {
      await updateProfile({ phone: phone.trim() })
      toast.success('Phone saved')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update phone')
    } finally {
      setSavingPhone(false)
    }
  }

  const handleLogout = () => {
    logout()
    toast.info('Signed out')
    navigate('/auth', { replace: true })
  }

  if (!user) return null

  const roleLabel = user.role === 'admin' ? 'Admin' : 'Citizen'

  return (
    <main ref={pageRef} className={`profile-page theme-${themeMode}`}>
      <div className="profile-content">
        {/* Top Hero */}
        <section className="profile-hero">
          <label className="profile-avatar-ring" title="Upload your profile photo">
            <input type="file" accept="image/*" className="sr-only" onChange={handleAvatarChange} />
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="profile-avatar-img" />
            ) : (
              <span className="profile-avatar-fallback">{getInitials(user.name)}</span>
            )}
            <span className="profile-avatar-edit" aria-hidden="true">
              <FiCamera size={14} />
            </span>
          </label>

          <div className="profile-hero-text">
            <h1>{user.name}</h1>
            <span className={`profile-role-badge ${user.role}`}>{roleLabel}</span>
          </div>
        </section>

        <hr className="profile-divider" />

        {/* Middle Row: Contact + Metrics */}
        <section className="profile-info-row">
          <div className="profile-card profile-contact-card">
            <div className="profile-contact-item">
              <FiMail aria-hidden="true" />
              <span><strong>Email:</strong> {user.email}</span>
            </div>
            <div className="profile-contact-item">
              <FiPhone aria-hidden="true" />
              <div className="profile-inline-edit">
                <strong>Phone:</strong>
                <input
                  type="tel"
                  placeholder="+92 300 1234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  onBlur={() => void handleSavePhone()}
                  disabled={savingPhone}
                  aria-label="Phone number"
                />
              </div>
            </div>
            <div className="profile-contact-item">
              <FiMapPin aria-hidden="true" />
              <div className="profile-inline-edit">
                <strong>Live in:</strong>
                <input
                  type="text"
                  value={liveIn}
                  onChange={(e) => setLiveIn(e.target.value)}
                  aria-label="Neighborhood or city"
                />
              </div>
            </div>
          </div>

          <div className="profile-card profile-metrics-card">
            <h2>Alert Metrics &amp; Status</h2>
            <div className="profile-metric-pill red">
              <span className="metric-dot red" aria-hidden="true" />
              Reported Alerts: <strong>{metrics.reported}</strong>
            </div>
            <div className="profile-metric-pill amber">
              <span className="metric-dot amber" aria-hidden="true" />
              In Progress: <strong>{metrics.inProgress}</strong>
            </div>
            <div className="profile-metric-pill green">
              <span className="metric-dot green" aria-hidden="true" />
              Resolved &amp; Fixed: <strong>{metrics.fixed}</strong>
            </div>
          </div>
        </section>

        {/* Lower Row: Security & Settings + Activity Logs */}
        <section className="profile-lower-grid">
          <div className="profile-settings-stack">
            <div className="profile-card">
              <h2>Security &amp; Access</h2>
              <button
                type="button"
                className="profile-action-row"
                onClick={() => toast.info('Password changes are managed securely by your Flonix admin.')}
              >
                <FiLock aria-hidden="true" />
                Change Password
              </button>
            </div>

            <div className="profile-card">
              <h2>System &amp; Settings</h2>
              <div className="profile-action-list">
                <button
                  type="button"
                  className="profile-action-row"
                  onClick={() => navigate('/about')}
                >
                  <FiInfo aria-hidden="true" />
                  About Flonix
                </button>
                <button
                  type="button"
                  className="profile-action-row"
                  onClick={() => {
                    const next = themeMode === 'white' ? 'mist' : 'white'
                    setThemeMode(next)
                    toast.success(`Theme: ${next === 'white' ? 'Clean White' : 'Soft Mist'}`)
                  }}
                >
                  <FiSun aria-hidden="true" />
                  Change Theme
                </button>
                <button
                  type="button"
                  className="profile-action-row danger"
                  onClick={handleLogout}
                >
                  <FiLogOut aria-hidden="true" />
                  Log Out
                </button>
              </div>
            </div>
          </div>

          <div className="profile-card profile-logs-card">
            <h2 className="profile-logs-heading">
              <FiFileText aria-hidden="true" />
              Activity Logs
            </h2>
            {activityLogs.length === 0 ? (
              <p className="profile-logs-empty">
                No reports submitted by this account yet.
              </p>
            ) : (
              <ul className="profile-logs-list">
                {activityLogs.map((item) => (
                  <li key={item.id}>
                    {item.status === 'Fixed' ? (
                      <FiCheck className="log-icon fixed" aria-hidden="true" />
                    ) : (
                      <FiAlertTriangle className="log-icon active" aria-hidden="true" />
                    )}
                    <span>
                      <strong>{item.status === 'Fixed' ? 'Fixed:' : 'Reported:'}</strong>{' '}
                      {item.type} at {item.area} · <em>{item.time}</em>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
