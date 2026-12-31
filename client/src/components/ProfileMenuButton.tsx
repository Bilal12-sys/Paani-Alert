import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import { FiLogOut, FiTruck, FiUser } from 'react-icons/fi'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

interface ProfileMenuButtonProps {
  className?: string
}

export default function ProfileMenuButton({ className = '' }: ProfileMenuButtonProps) {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const wrapRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const popup = popupRef.current
    if (!open || !popup) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.fromTo(
        popup,
        { opacity: 0, y: -12, scale: 0.9 },
        { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: 'back.out(1.7)', clearProps: 'transform' },
      ).fromTo(
        popup.querySelectorAll('.avatar-popup-head, .avatar-popup-divider, .avatar-popup-actions > button'),
        { y: 8, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.22, stagger: 0.045, clearProps: 'transform,opacity' },
        '-=0.14',
      )
    })
    return () => mm.revert()
  }, [open])

  useEffect(() => {
    if (!open) return
    const handleOutside = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  if (!user) return null

  return (
    <div ref={wrapRef} className={`profile-menu-wrap ${className}`}>
      <button
        type="button"
        className={`header-avatar-btn floating-avatar-btn ${open ? 'open' : ''}`}
        aria-label="Open account menu"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((prev) => !prev)}
      >
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt={user.name} className="header-avatar-img" />
        ) : (
          <span className="header-avatar-fallback">{getInitials(user.name)}</span>
        )}
      </button>

      {open && (
        <div ref={popupRef} className="avatar-popup" role="menu" aria-label="User menu">
          <div className="avatar-popup-head">
            <div className="avatar-popup-ring">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="avatar-popup-img" />
              ) : (
                <span className="avatar-popup-fallback">{getInitials(user.name)}</span>
              )}
            </div>
            <div className="avatar-popup-identity">
              <strong className="avatar-popup-name">{user.name}</strong>
              <span className="avatar-popup-role">{isAdmin ? 'Admin' : 'Citizen'}</span>
            </div>
          </div>
          <div className="avatar-popup-divider" aria-hidden="true" />
          <div className="avatar-popup-actions">
            <button
              type="button"
              role="menuitem"
              className="avatar-popup-item"
              onClick={() => {
                setOpen(false)
                navigate('/profile')
              }}
            >
              <FiUser aria-hidden="true" />
              View Profile
            </button>

            {isAdmin && (
              <button
                type="button"
                role="menuitem"
                className="avatar-popup-item"
                onClick={() => {
                  setOpen(false)
                  navigate('/queue')
                }}
              >
                <FiTruck aria-hidden="true" />
                Tanker Queue
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              className="avatar-popup-logout"
              onClick={() => {
                setOpen(false)
                logout()
                toast.info('Signed out')
                navigate('/auth', { replace: true })
              }}
            >
              <FiLogOut aria-hidden="true" />
              Log Out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
