import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import {
  FiFilePlus,
  FiGrid,
  FiLogOut,
  FiMap,
  FiMenu,
  FiTruck,
  FiUser,
  FiX,
} from 'react-icons/fi'
import { toast } from 'sonner'
import logoImg from '../assets/flonix-logo-nobg.png'
import { useAuth } from '../context/AuthContext'

const CITIZEN_NAV_ITEMS = [
  { to: '/', label: 'Live Map', icon: FiMap, end: true },
  { to: '/report', label: 'Report an Issue', icon: FiFilePlus, end: false },
  { to: '/queue', label: 'Water Tanker Queue', icon: FiTruck, end: false },
]

const ADMIN_NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: FiGrid, end: true },
  { to: '/map', label: 'Live Map', icon: FiMap, end: true },
  { to: '/report', label: 'Report an Issue', icon: FiFilePlus, end: false },
  { to: '/queue', label: 'Water Tanker Queue', icon: FiTruck, end: false },
]

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export default function SiteHeader() {
  const headerRef = useRef<HTMLElement>(null)
  const drawerRef = useRef<HTMLDialogElement>(null)
  const avatarWrapRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, isAuthenticated, isAdmin, logout } = useAuth()

  const [menuOpen, setMenuOpen] = useState(false)
  const avatarUrl = user?.avatarUrl || ''

  const navItems = isAdmin ? ADMIN_NAV_ITEMS : CITIZEN_NAV_ITEMS

  useEffect(() => {
    const header = headerRef.current
    if (!header) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.fromTo(
        header.querySelector('.brand-logo-wrap'),
        { scale: 0.72, rotation: -12, opacity: 0 },
        { scale: 1, rotation: 0, opacity: 1, duration: 0.55, ease: 'back.out(1.7)', clearProps: 'transform,opacity' },
      )
        .fromTo(
          header.querySelectorAll('.brand-name, .hackathon-chip'),
          { x: -12, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.4, stagger: 0.06, clearProps: 'transform,opacity' },
          '-=0.35',
        )
        .fromTo(
          header.querySelectorAll('.header-nav-link'),
          { y: -10, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.36, stagger: 0.05, clearProps: 'transform,opacity' },
          '-=0.3',
        )
        .fromTo(
          header.querySelectorAll('.header-actions > *'),
          { scale: 0.88, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.34, stagger: 0.05, clearProps: 'transform,opacity' },
          '-=0.25',
        )
    })

    return () => mm.revert()
  }, [])

  useEffect(() => {
    const dialog = drawerRef.current
    if (dialog?.open) {
      dialog.close()
    }
    setMenuOpen(false)
  }, [location.pathname])

  // Animate avatar popup opening with staggered micro-cascade
  useEffect(() => {
    const popup = popupRef.current
    if (!menuOpen || !popup) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.fromTo(
        popup,
        { opacity: 0, y: -12, scale: 0.9 },
        { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: 'back.out(1.7)', clearProps: 'transform' },
      )
        .fromTo(
          popup.querySelectorAll('.avatar-popup-head, .avatar-popup-divider, .avatar-popup-actions > button'),
          { y: 8, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.24, stagger: 0.045, clearProps: 'transform,opacity' },
          '-=0.16',
        )
    })
    return () => mm.revert()
  }, [menuOpen])

  // Close popup on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (avatarWrapRef.current && !avatarWrapRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [menuOpen])

  const openDrawer = () => {
    const dialog = drawerRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
  }

  const closeDrawer = () => {
    const dialog = drawerRef.current
    if (dialog?.open) {
      dialog.close()
    }
  }

  const roleLabel = user?.role === 'admin' ? 'Admin' : 'Citizen'

  return (
    <>
      <header ref={headerRef} className="site-header">
        <div className="brand-group">
          <NavLink to={isAdmin ? '/dashboard' : '/'} className="brand-link" aria-label="Flonix Home">
            <span className="brand-logo-wrap">
              <img src={logoImg} alt="Flonix logo" className="brand-logo-img" />
            </span>
            <span className="brand-name">Flonix</span>
          </NavLink>
          <span className="hackathon-chip">
            {isAdmin ? 'Admin' : 'Citizen'}
          </span>
        </div>

        <nav className="header-nav" aria-label="Primary navigation">
          {navItems.map((item) => {
            const [itemPath, itemHash] = item.to.split('#')
            const isTabActive = itemHash
              ? location.pathname === itemPath && location.hash === `#${itemHash}`
              : item.to === '/dashboard'
                ? location.pathname === '/dashboard' && !location.hash
                : item.end
                  ? location.pathname === itemPath
                  : location.pathname.startsWith(itemPath)

            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`header-nav-link ${isTabActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            )
          })}
        </nav>

        <div className="header-actions">
          {isAuthenticated && user ? (
            <div ref={avatarWrapRef} className="header-avatar-wrap">
              <button
                type="button"
                className={`header-avatar-btn ${menuOpen ? 'open' : ''}`}
                aria-label="Open account menu"
                aria-expanded={menuOpen}
                aria-haspopup="true"
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt={user.name} className="header-avatar-img" />
                ) : (
                  <span className="header-avatar-fallback">{getInitials(user.name)}</span>
                )}
              </button>

              {menuOpen && (
                <div ref={popupRef} className="avatar-popup" role="menu" aria-label="User menu">
                  <div className="avatar-popup-head">
                    <div className="avatar-popup-ring">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt={user.name} className="avatar-popup-img" />
                      ) : (
                        <span className="avatar-popup-fallback">{getInitials(user.name)}</span>
                      )}
                    </div>

                    <div className="avatar-popup-identity">
                      <strong className="avatar-popup-name">{user.name}</strong>
                      <span className="avatar-popup-role">{roleLabel}</span>
                    </div>
                  </div>

                  <div className="avatar-popup-divider" aria-hidden="true" />

                  <div className="avatar-popup-actions">
                    <button
                      type="button"
                      role="menuitem"
                      className="avatar-popup-item"
                      onClick={() => {
                        setMenuOpen(false)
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
                          setMenuOpen(false)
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
                        setMenuOpen(false)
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
          ) : (
            <NavLink to="/auth" className="btn-secondary" style={{ padding: '7px 12px', fontSize: 12.5 }}>
              <FiUser aria-hidden="true" />
              Sign in
            </NavLink>
          )}

          <button
            type="button"
            className="drawer-trigger"
            aria-label="Open navigation menu"
            aria-controls="mobile-nav-drawer"
            onClick={openDrawer}
          >
            <FiMenu aria-hidden="true" />
          </button>
        </div>
      </header>

      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        className="nav-drawer"
        aria-label="Navigation menu"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeDrawer()
          }
        }}
      >
        <div className="nav-drawer-panel">
          <div className="nav-drawer-head">
            <span className="brand-link">
              <span className="brand-logo-wrap">
                <img src={logoImg} alt="" className="brand-logo-img" />
              </span>
              <span className="brand-name">Flonix</span>
            </span>
            <button
              type="button"
              className="dialog-close-btn"
              aria-label="Close navigation menu"
              autoFocus
              onClick={closeDrawer}
            >
              <FiX aria-hidden="true" />
            </button>
          </div>

          <nav className="nav-drawer-links" aria-label="Mobile navigation">
            {navItems.map(({ to, label, icon: Icon, end }) => {
              const [itemPath, itemHash] = to.split('#')
              const isTabActive = itemHash
                ? location.pathname === itemPath && location.hash === `#${itemHash}`
                : to === '/dashboard'
                  ? location.pathname === '/dashboard' && !location.hash
                  : end
                    ? location.pathname === itemPath
                    : location.pathname.startsWith(itemPath)

              return (
                <NavLink
                  key={to}
                  to={to}
                  className={`nav-drawer-link ${isTabActive ? 'active' : ''}`}
                  onClick={closeDrawer}
                >
                  <Icon aria-hidden="true" />
                  {label}
                </NavLink>
              )
            })}

            {isAuthenticated && (
              <NavLink
                to="/profile"
                className={({ isActive }) => `nav-drawer-link ${isActive ? 'active' : ''}`}
                onClick={closeDrawer}
              >
                <FiUser aria-hidden="true" />
                Profile
              </NavLink>
            )}
          </nav>

          {isAuthenticated && user && (
            <div className="nav-drawer-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  closeDrawer()
                  logout()
                  toast.info('Signed out')
                  navigate('/auth', { replace: true })
                }}
              >
                <FiLogOut aria-hidden="true" />
                Log Out
              </button>
            </div>
          )}
        </div>
      </dialog>
    </>
  )
}
