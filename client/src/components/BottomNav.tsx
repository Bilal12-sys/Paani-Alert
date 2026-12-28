import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { gsap } from 'gsap'
import { FiFilePlus, FiGrid, FiMap, FiTruck } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import '../styles/bottom-nav.css'

interface NavItemConfig {
  to: string
  label: string
  shortLabel: string
  icon: typeof FiMap
  end: boolean
}

const ADMIN_ITEMS: [NavItemConfig, NavItemConfig, NavItemConfig] = [
  { to: '/map', label: 'Map', shortLabel: 'Map', icon: FiMap, end: true },
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Dash', icon: FiGrid, end: true },
  { to: '/report', label: 'Report', shortLabel: 'Report', icon: FiFilePlus, end: false },
]

const CITIZEN_ITEMS: [NavItemConfig, NavItemConfig, NavItemConfig] = [
  { to: '/report', label: 'Report', shortLabel: 'Report', icon: FiFilePlus, end: false },
  { to: '/', label: 'Live Map', shortLabel: 'Map', icon: FiMap, end: true },
  { to: '/queue', label: 'Tanker', shortLabel: 'Tanker', icon: FiTruck, end: false },
]

export default function BottomNav() {
  const { isAdmin } = useAuth()
  const location = useLocation()
  const navRef = useRef<HTMLElement>(null)
  const ringRef = useRef<HTMLSpanElement>(null)

  const [leftItem, centerItem, rightItem] = isAdmin ? ADMIN_ITEMS : CITIZEN_ITEMS

  const isRouteActive = (item: NavItemConfig) => {
    if (item.end) return location.pathname === item.to
    return location.pathname.startsWith(item.to)
  }

  // Springy GSAP entrance + breathing glow pulse around the raised center button
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          nav,
          { y: 92, opacity: 0, scale: 0.94 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.62,
            delay: 0.12,
            ease: 'back.out(1.45)',
            clearProps: 'transform,opacity',
          },
        )

        gsap.fromTo(
          '.bottom-nav-center',
          { y: 18, scale: 0.65, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.65,
            delay: 0.28,
            ease: 'elastic.out(1, 0.58)',
            clearProps: 'transform,opacity',
          },
        )

        if (ringRef.current) {
          gsap.fromTo(
            ringRef.current,
            { scale: 0.95, opacity: 0.65 },
            {
              scale: 1.32,
              opacity: 0,
              duration: 1.9,
              repeat: -1,
              ease: 'power2.out',
            },
          )
        }
      })
    }, nav)

    return () => ctx.revert()
  }, [])

  // Tactile bounce when switching tabs
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const activeEl = nav.querySelector<HTMLElement>('.bottom-nav-item.active, .bottom-nav-center.active')
    if (!activeEl) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        activeEl,
        { scale: 0.9 },
        { scale: 1, duration: 0.42, ease: 'back.out(2.2)', clearProps: 'transform' },
      )
    })
    return () => mm.revert()
  }, [location.pathname])

  const bounceTap = (el: HTMLElement | null) => {
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.fromTo(
      el,
      { scale: 0.86 },
      { scale: 1, duration: 0.36, ease: 'back.out(2.4)', clearProps: 'transform' },
    )
  }

  const LeftIcon = leftItem.icon
  const CenterIcon = centerItem.icon
  const RightIcon = rightItem.icon

  return (
    <nav ref={navRef} className="bottom-nav" aria-label="Mobile quick navigation">
      <NavLink
        to={leftItem.to}
        className={`bottom-nav-item ${isRouteActive(leftItem) ? 'active' : ''}`}
        onClick={(e) => bounceTap(e.currentTarget)}
      >
        <LeftIcon aria-hidden="true" />
        <span>{leftItem.label}</span>
      </NavLink>

      <div className="bottom-nav-center-slot">
        <NavLink
          to={centerItem.to}
          aria-label={centerItem.label}
          className={`bottom-nav-center ${isRouteActive(centerItem) ? 'active' : ''}`}
          onClick={(e) => bounceTap(e.currentTarget)}
        >
          <span ref={ringRef} className="bottom-nav-center-ring" aria-hidden="true" />
          <CenterIcon aria-hidden="true" />
          <span className="bottom-nav-center-label">{centerItem.shortLabel}</span>
        </NavLink>
      </div>

      <NavLink
        to={rightItem.to}
        className={`bottom-nav-item ${isRouteActive(rightItem) ? 'active' : ''}`}
        onClick={(e) => bounceTap(e.currentTarget)}
      >
        <RightIcon aria-hidden="true" />
        <span>{rightItem.label}</span>
      </NavLink>
    </nav>
  )
}
