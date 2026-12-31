import { useEffect, useRef } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import {
  FiChevronLeft,
  FiFilePlus,
  FiGrid,
  FiInfo,
  FiLogOut,
  FiMap,
  FiTruck,
} from 'react-icons/fi'
import { toast } from 'sonner'
import logoImg from '../assets/flonix-logo-nobg.png'
import { useAuth } from '../context/AuthContext'
import '../styles/sidebar.css'

interface AppSidebarProps {
  open: boolean
  onClose: () => void
}

const CITIZEN_ITEMS = [
  { to: '/', label: 'Live Map', desc: 'Explore Karachi pins', icon: FiMap, end: true },
  { to: '/report', label: 'Report an Issue', desc: 'Pin leak or flood', icon: FiFilePlus, end: false },
  { to: '/queue', label: 'Tanker Queue', desc: 'Request water tanker', icon: FiTruck, end: false },
  { to: '/about', label: 'About Flonix', desc: 'How it works', icon: FiInfo, end: false },
]

const ADMIN_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', desc: 'Command overview', icon: FiGrid, end: true },
  { to: '/map', label: 'Live Map', desc: 'Explore Karachi pins', icon: FiMap, end: true },
  { to: '/report', label: 'Report an Issue', desc: 'Pin leak or flood', icon: FiFilePlus, end: false },
  { to: '/queue', label: 'Tanker Queue', desc: 'Manage dispatch', icon: FiTruck, end: false },
  { to: '/about', label: 'About Flonix', desc: 'How it works', icon: FiInfo, end: false },
]

export default function AppSidebar({ open, onClose }: AppSidebarProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, isAdmin, logout } = useAuth()
  const backdropRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const isFirstRender = useRef(true)

  const navItems = isAdmin ? ADMIN_ITEMS : CITIZEN_ITEMS

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    if (open) onClose()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname])

  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open || !panelRef.current || !backdropRef.current) return
    const panel = panelRef.current
    const backdrop = backdropRef.current

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.fromTo(
        backdrop,
        { opacity: 0 },
        { opacity: 1, duration: 0.24 },
      )
        .fromTo(
          panel,
          { x: -320, opacity: 0.7 },
          { x: 0, opacity: 1, duration: 0.36, ease: 'power4.out', clearProps: 'transform' },
          0,
        )
        .fromTo(
          panel.querySelectorAll('.aside-brand, .aside-collapse-btn'),
          { y: -8, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.24, stagger: 0.05, clearProps: 'transform,opacity' },
          '-=0.22',
        )
        .fromTo(
          panel.querySelectorAll('.aside-nav-card'),
          { x: -18, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.28, stagger: 0.045, clearProps: 'transform,opacity' },
          '-=0.2',
        )
        .fromTo(
          panel.querySelectorAll('.aside-footer'),
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.24, clearProps: 'transform,opacity' },
          '-=0.14',
        )
    })

    return () => mm.revert()
  }, [open])

  if (!open) return null

  return (
    <div
      ref={backdropRef}
      className="aside-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <aside
        ref={panelRef}
        className="aside-panel"
        aria-label="Primary navigation sidebar"
      >
        <div className="aside-head">
          <NavLink
            to={isAdmin ? '/dashboard' : '/'}
            className="aside-brand"
            onClick={onClose}
          >
            <span className="aside-logo-wrap">
              <img src={logoImg} alt="Flonix logo" className="aside-logo-img" />
            </span>
            <span className="aside-brand-text">
              <strong>Flonix</strong>
              <span>{isAdmin ? 'Admin Portal' : 'Karachi Water'}</span>
            </span>
          </NavLink>

          <button
            type="button"
            className="aside-collapse-btn"
            aria-label="Close navigation sidebar"
            autoFocus
            onClick={onClose}
          >
            <FiChevronLeft aria-hidden="true" />
          </button>
        </div>

        <div className="aside-divider" aria-hidden="true" />

        <nav className="aside-nav" aria-label="Sidebar navigation">
          {navItems.map(({ to, label, desc, icon: Icon, end }) => {
            const isActive = end
              ? location.pathname === to
              : location.pathname.startsWith(to)

            return (
              <NavLink
                key={to}
                to={to}
                className={`aside-nav-card ${isActive ? 'active' : ''}`}
                onClick={onClose}
              >
                <span className="aside-nav-icon" aria-hidden="true">
                  <Icon />
                </span>
                <span className="aside-nav-copy">
                  <strong>{label}</strong>
                  <span>{desc}</span>
                </span>
              </NavLink>
            )
          })}
        </nav>

        <div className="aside-divider" aria-hidden="true" />

        <div className="aside-footer">
          {isAuthenticated && (
            <button
              type="button"
              className="aside-logout-btn"
              onClick={() => {
                onClose()
                logout()
                toast.info('Signed out')
                navigate('/auth', { replace: true })
              }}
            >
              <FiLogOut aria-hidden="true" />
              Log Out
            </button>
          )}
        </div>
      </aside>
    </div>
  )
}
