import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { gsap } from 'gsap'
import {
  FiFilePlus,
  FiInfo,
  FiMap,
  FiMenu,
  FiTruck,
  FiUser,
  FiX,
} from 'react-icons/fi'
import { toast } from 'sonner'
import logoImg from '../assets/logo.svg'

const NAV_ITEMS = [
  { to: '/', label: 'Live Map', icon: FiMap, end: true },
  { to: '/report', label: 'Report an Issue', icon: FiFilePlus, end: false },
  { to: '/queue', label: 'Water Tanker Queue', icon: FiTruck, end: false },
  { to: '/about', label: 'About', icon: FiInfo, end: false },
]

export default function SiteHeader() {
  const headerRef = useRef<HTMLElement>(null)
  const drawerRef = useRef<HTMLDialogElement>(null)
  const location = useLocation()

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
  }, [location.pathname])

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

  return (
    <>
      <header ref={headerRef} className="site-header">
        <div className="brand-group">
          <NavLink to="/" className="brand-link" aria-label="Paani Alert Home">
            <span className="brand-logo-wrap">
              <img src={logoImg} alt="Paani Alert logo" className="brand-logo-img" />
            </span>
            <span className="brand-name">
              PAANI <span>ALERT</span>
            </span>
          </NavLink>
          <span className="hackathon-chip">CODESTORM HACK DAY KARACHI • TASK 1 OF 6</span>
        </div>

        <nav className="header-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `header-nav-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <span className="status-pill coverage" title="Coverage area">
            <span className="status-dot" aria-hidden="true" />
            <span className="coverage-label">Karachi coverage</span>
          </span>

          <button
            type="button"
            className="profile-btn"
            aria-label="Community profile"
            onClick={() =>
              toast.info('Guest mode active — all reports & requests save locally in your browser.')
            }
          >
            <FiUser aria-hidden="true" />
          </button>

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
              <span className="brand-name">
                PAANI <span>ALERT</span>
              </span>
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
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `nav-drawer-link ${isActive ? 'active' : ''}`}
                onClick={closeDrawer}
              >
                <Icon aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="nav-drawer-footer">
            <span className="status-pill coverage">
              <span className="status-dot" aria-hidden="true" />
              Karachi coverage
            </span>
          </div>
        </div>
      </dialog>
    </>
  )
}
