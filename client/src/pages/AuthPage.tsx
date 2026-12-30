import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import {
  FiArrowRight,
  FiCamera,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiPhone,
  FiUser,
} from 'react-icons/fi'
import { toast } from 'sonner'
import flonixLogo from '../assets/flonix-logo-nobg.png'
import { useAuth } from '../context/AuthContext'
import './AuthPage.css'

type AuthMode = 'login' | 'register'

interface FloatingPinConfig {
  id: string
  light: string
  base: string
  deep: string
  occluded: string
  bounce: string
  className: string
  delay: number
  bobDistance: number
  duration: number
  tilt: number
}

const FLOATING_PINS: FloatingPinConfig[] = [
  {
    id: 'pin-red-left',
    light: '#ffc4c6',
    base: '#ec585d',
    deep: '#be2d33',
    occluded: '#7e1a20',
    bounce: '#96e4f2',
    className: 'water-pin pin-red-left',
    delay: 0.1,
    bobDistance: 7,
    duration: 3.6,
    tilt: -4,
  },
  {
    id: 'pin-green-left',
    light: '#a8f0d5',
    base: '#38a67c',
    deep: '#1f7454',
    occluded: '#114734',
    bounce: '#9be7f2',
    className: 'water-pin pin-green-left',
    delay: 0.45,
    bobDistance: 10,
    duration: 4.0,
    tilt: 3.5,
  },
  {
    id: 'pin-orange-left',
    light: '#ffdcba',
    base: '#f28b3c',
    deep: '#c75d16',
    occluded: '#84390a',
    bounce: '#9de5f2',
    className: 'water-pin pin-orange-left',
    delay: 0.72,
    bobDistance: 7,
    duration: 3.3,
    tilt: -4.5,
  },
  {
    id: 'pin-red-right',
    light: '#ffc4c6',
    base: '#ec585d',
    deep: '#be2d33',
    occluded: '#7e1a20',
    bounce: '#96e4f2',
    className: 'water-pin pin-red-right',
    delay: 0.25,
    bobDistance: 6,
    duration: 3.8,
    tilt: 4,
  },
  {
    id: 'pin-orange-right',
    light: '#ffdcba',
    base: '#f28b3c',
    deep: '#c75d16',
    occluded: '#84390a',
    bounce: '#9de5f2',
    className: 'water-pin pin-orange-right',
    delay: 0.58,
    bobDistance: 9,
    duration: 4.2,
    tilt: -3.5,
  },
  {
    id: 'pin-green-right',
    light: '#a8f0d5',
    base: '#38a67c',
    deep: '#1f7454',
    occluded: '#114734',
    bounce: '#9be7f2',
    className: 'water-pin pin-green-right',
    delay: 0.88,
    bobDistance: 11,
    duration: 3.5,
    tilt: 4,
  },
]

/**
 * Sculpted 3D ceramic/glossy teardrop map pin with:
 * - Volumetric side thickness extrusion
 * - Multi-stop spherical core lighting
 * - Inner hole cast shadow & bevel
 * - Cool aqua water bounce light along the bottom edge
 */
function MapPin3D({ pin, suffix = '' }: { pin: FloatingPinConfig; suffix?: string }) {
  const uid = `${pin.id}${suffix}`
  return (
    <svg viewBox="0 0 76 92" className="pin-svg" aria-hidden="true">
      <defs>
        {/* Main glossy front body gradient */}
        <radialGradient id={`${uid}-body`} cx="30%" cy="22%" r="76%">
          <stop offset="0%" stopColor={pin.light} />
          <stop offset="32%" stopColor={pin.base} />
          <stop offset="76%" stopColor={pin.deep} />
          <stop offset="100%" stopColor={pin.occluded} />
        </radialGradient>

        {/* Extruded 3D side rim for physical thickness */}
        <linearGradient id={`${uid}-side`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={pin.deep} />
          <stop offset="65%" stopColor={pin.occluded} />
          <stop offset="100%" stopColor={pin.bounce} stopOpacity="0.65" />
        </linearGradient>

        {/* Inner hole rim shadow giving carved depth */}
        <linearGradient id={`${uid}-hole-rim`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={pin.occluded} stopOpacity="0.9" />
          <stop offset="55%" stopColor={pin.deep} stopOpacity="0.35" />
          <stop offset="100%" stopColor={pin.light} stopOpacity="0.72" />
        </linearGradient>

        {/* Aqua water bounce light rising from waves */}
        <linearGradient id={`${uid}-bounce`} x1="50%" y1="100%" x2="50%" y2="45%">
          <stop offset="0%" stopColor={pin.bounce} stopOpacity="0.62" />
          <stop offset="100%" stopColor={pin.bounce} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Back extruded thickness layer (shifted slightly right/down for 3D mass) */}
      <path
        d="M40.5 7C24.8 7 12.2 19.6 12.2 35.3c0 20.1 24.5 43.2 26.5 45a2.8 2.8 0 0 0 3.6 0c2-1.8 26.5-24.9 26.5-45C68.8 19.6 56.2 7 40.5 7zm0 39.8a11.6 11.6 0 1 1 11.6-11.6 11.6 11.6 0 0 1-11.6 11.6z"
        fill={`url(#${uid}-side)`}
      />

      {/* Front glossy sculpted body */}
      <path
        d="M36.5 5C20.8 5 8.2 17.6 8.2 33.3c0 20.1 24.5 43.2 26.5 45a2.8 2.8 0 0 0 3.6 0c2-1.8 26.5-24.9 26.5-45C64.8 17.6 52.2 5 36.5 5zm0 39.8a11.6 11.6 0 1 1 11.6-11.6 11.6 11.6 0 0 1-11.6 11.6z"
        fill={`url(#${uid}-body)`}
      />

      {/* Subtle aqua reflected bounce light from water */}
      <path
        d="M36.5 5C20.8 5 8.2 17.6 8.2 33.3c0 20.1 24.5 43.2 26.5 45a2.8 2.8 0 0 0 3.6 0c2-1.8 26.5-24.9 26.5-45C64.8 17.6 52.2 5 36.5 5zm0 39.8a11.6 11.6 0 1 1 11.6-11.6 11.6 11.6 0 0 1-11.6 11.6z"
        fill={`url(#${uid}-bounce)`}
        style={{ mixBlendMode: 'soft-light' }}
      />

      {/* Carved inner hole bevel */}
      <circle
        cx="36.5"
        cy="33.2"
        r="12.5"
        fill="none"
        stroke={`url(#${uid}-hole-rim)`}
        strokeWidth="2.8"
      />

      {/* Crisp bright top-left studio rim highlight */}
      <path
        d="M17.5 23.5c2.8-8.2 10.1-14.2 19-14.8"
        fill="none"
        stroke="rgba(255,255,255,0.62)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Glossy ceramic specular oval */}
      <ellipse
        cx="25"
        cy="19"
        rx="8.2"
        ry="4.4"
        transform="rotate(-32 25 19)"
        fill="rgba(255,255,255,0.56)"
      />
      <circle cx="19" cy="27.5" r="2.2" fill="rgba(255,255,255,0.34)" />
    </svg>
  )
}

/**
 * Interactive 3D-beveled crystal diamond grid canvas.
 * - Soft gray beveled facets at rest
 * - Hovering OUTSIDE the card paints a refracted light-blue watercolor trail
 * - Hovering INSIDE the card stops and fades the trail immediately
 */
function CrystalGridCanvas({
  cardRef,
  containerRef,
}: {
  cardRef: React.RefObject<HTMLElement | null>
  containerRef: React.RefObject<HTMLDivElement | null>
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let dpr = 1
    let rafId = 0

    const halfW = 48
    const halfH = 48

    let pointerActive = false
    let overCard = false
    let targetX = -1000
    let targetY = -1000
    let cursorX = -1000
    let cursorY = -1000
    let haloAlpha = 0

    const cellEnergy = new Map<string, { cx: number; cy: number; energy: number; tint: number }>()

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = container.clientWidth
      height = container.clientHeight
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const paintNearbyDiamonds = (px: number, py: number) => {
      const brushRadius = 165
      const minRow = Math.floor((py - brushRadius) / halfH) - 1
      const maxRow = Math.ceil((py + brushRadius) / halfH) + 1
      const minCol = Math.floor((px - brushRadius) / (halfW * 2)) - 1
      const maxCol = Math.ceil((px + brushRadius) / (halfW * 2)) + 1

      for (let row = minRow; row <= maxRow; row++) {
        const offsetX = row % 2 === 0 ? 0 : halfW
        const cy = row * halfH
        for (let col = minCol; col <= maxCol; col++) {
          const cx = col * halfW * 2 + offsetX
          const dist = Math.hypot(cx - px, cy - py)
          if (dist < brushRadius) {
            const strength = Math.pow(1 - dist / brushRadius, 1.3)
            const key = `${row}:${col}`
            const existing = cellEnergy.get(key)
            const tint = Math.abs(Math.sin(row * 12.9898 + col * 78.233)) % 1
            if (!existing || strength > existing.energy) {
              cellEnergy.set(key, {
                cx,
                cy,
                energy: existing ? Math.max(existing.energy, strength) : strength,
                tint,
              })
            }
          }
        }
      }
    }

    const isInsideCard = (clientX: number, clientY: number) => {
      const card = cardRef.current
      if (!card) return false
      const r = card.getBoundingClientRect()
      return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      targetX = e.clientX - rect.left
      targetY = e.clientY - rect.top
      if (cursorX < -500) {
        cursorX = targetX
        cursorY = targetY
      }
      overCard = isInsideCard(e.clientX, e.clientY)
      pointerActive = !overCard
      if (!reducedMotion && pointerActive) {
        paintNearbyDiamonds(targetX, targetY)
      }
    }

    const onPointerLeave = () => {
      pointerActive = false
      overCard = false
    }

    const drawDiamond = (cx: number, cy: number, hw: number, hh: number) => {
      ctx.beginPath()
      ctx.moveTo(cx, cy - hh)
      ctx.lineTo(cx + hw, cy)
      ctx.lineTo(cx, cy + hh)
      ctx.lineTo(cx - hw, cy)
      ctx.closePath()
    }

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height)

      cursorX += (targetX - cursorX) * 0.2
      cursorY += (targetY - cursorY) * 0.2
      const desiredAlpha = pointerActive && !overCard ? 1 : 0
      haloAlpha += (desiredAlpha - haloAlpha) * 0.1

      const gridFadeStart = height * 0.56
      const gridFadeEnd = height * 0.88
      const rows = Math.ceil(height / halfH) + 2
      const cols = Math.ceil(width / (halfW * 2)) + 2

      // Soft ambient watercolor spotlight behind lit crystal tiles
      if (haloAlpha > 0.01) {
        const halo = ctx.createRadialGradient(cursorX, cursorY, 0, cursorX, cursorY, 210)
        halo.addColorStop(0, `rgba(116, 206, 245, ${0.3 * haloAlpha})`)
        halo.addColorStop(0.5, `rgba(165, 228, 248, ${0.15 * haloAlpha})`)
        halo.addColorStop(1, 'rgba(186, 238, 252, 0)')
        ctx.fillStyle = halo
        ctx.fillRect(0, 0, width, height)
      }

      // Base 3D-beveled crystal facets (clearer gray shadow edge + crisp white highlight edge)
      for (let row = -1; row <= rows; row++) {
        const offsetX = row % 2 === 0 ? 0 : halfW
        const cy = row * halfH
        const fade =
          cy <= gridFadeStart
            ? 1
            : Math.max(0, 1 - (cy - gridFadeStart) / (gridFadeEnd - gridFadeStart))
        if (fade <= 0.01) continue

        for (let col = -1; col <= cols; col++) {
          const cx = col * halfW * 2 + offsetX
          // Crisp glass highlight bevel
          ctx.beginPath()
          ctx.moveTo(cx - halfW, cy)
          ctx.lineTo(cx, cy - halfH)
          ctx.lineTo(cx + halfW, cy)
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.95 * fade})`
          ctx.lineWidth = 1.5
          ctx.stroke()

          // Stronger cool shadow bevel
          ctx.beginPath()
          ctx.moveTo(cx + halfW, cy)
          ctx.lineTo(cx, cy + halfH)
          ctx.lineTo(cx - halfW, cy)
          ctx.strokeStyle = `rgba(148, 178, 192, ${0.88 * fade})`
          ctx.lineWidth = 1.35
          ctx.stroke()

          drawDiamond(cx, cy, halfW, halfH)
          ctx.strokeStyle = `rgba(162, 189, 202, ${0.58 * fade})`
          ctx.lineWidth = 1.05
          ctx.stroke()
        }
      }

      // Painted refracted watercolor crystal tiles (active on hover outside card)
      for (const [key, cell] of cellEnergy) {
        if (!reducedMotion && pointerActive && !overCard) {
          const d = Math.hypot(cell.cx - cursorX, cell.cy - cursorY)
          if (d < 135) {
            cell.energy = Math.max(cell.energy, Math.pow(1 - d / 135, 1.35) * 0.88)
          }
        }
        cell.energy *= overCard ? 0.86 : 0.962
        if (cell.energy < 0.015) {
          cellEnergy.delete(key)
          continue
        }

        const fade =
          cell.cy <= gridFadeStart
            ? 1
            : Math.max(0, 1 - (cell.cy - gridFadeStart) / (gridFadeEnd - gridFadeStart))
        const a = cell.energy * fade
        if (a <= 0.01) continue

        // Diagonal glossy glass facet gradient
        const tileGrad = ctx.createLinearGradient(
          cell.cx - halfW,
          cell.cy - halfH,
          cell.cx + halfW,
          cell.cy + halfH,
        )
        const r = Math.round(92 + cell.tint * 52)
        const g = Math.round(196 + cell.tint * 30)
        const b = Math.round(238 + cell.tint * 14)
        tileGrad.addColorStop(0, `rgba(225, 249, 255, ${0.52 * a})`)
        tileGrad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${0.36 * a})`)
        tileGrad.addColorStop(1, `rgba(56, 168, 210, ${0.28 * a})`)

        drawDiamond(cell.cx, cell.cy, halfW - 1.5, halfH - 1.5)
        ctx.fillStyle = tileGrad
        ctx.fill()

        // Refracted 3D inner highlight bevel
        ctx.beginPath()
        ctx.moveTo(cell.cx - halfW + 2, cell.cy)
        ctx.lineTo(cell.cx, cell.cy - halfH + 2)
        ctx.lineTo(cell.cx + halfW - 2, cell.cy)
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.88 * a})`
        ctx.lineWidth = 1.4
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(cell.cx + halfW - 2, cell.cy)
        ctx.lineTo(cell.cx, cell.cy + halfH - 2)
        ctx.lineTo(cell.cx - halfW + 2, cell.cy)
        ctx.strokeStyle = `rgba(42, 160, 202, ${0.62 * a})`
        ctx.lineWidth = 1.25
        ctx.stroke()
      }

      // Elevated faceted diamond intersection studs
      for (let row = -1; row <= rows; row++) {
        const offsetX = row % 2 === 0 ? 0 : halfW
        const cy = row * halfH
        const fade =
          cy <= gridFadeStart
            ? 1
            : Math.max(0, 1 - (cy - gridFadeStart) / (gridFadeEnd - gridFadeStart))
        if (fade <= 0.01) continue

        for (let col = -1; col <= cols; col++) {
          const cx = col * halfW * 2 + offsetX
          const topX = cx
          const topY = cy - halfH
          const dist = haloAlpha > 0.01 ? Math.hypot(topX - cursorX, topY - cursorY) : 9999
          const glow = dist < 180 ? (1 - dist / 180) * haloAlpha : 0

          const size = 4 + glow * 2.4
          ctx.save()
          ctx.translate(topX, topY)
          ctx.rotate(Math.PI / 4)
          if (glow > 0.08) {
            ctx.shadowColor = 'rgba(56, 182, 224, 0.72)'
            ctx.shadowBlur = 10 * glow
          }
          ctx.fillStyle =
            glow > 0.06
              ? `rgba(66, 186, 224, ${(0.6 + glow * 0.36) * fade})`
              : `rgba(186, 208, 218, ${0.78 * fade})`
          ctx.fillRect(-size / 2, -size / 2, size, size)
          ctx.restore()
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame)
      }
    }

    resize()
    drawFrame()

    window.addEventListener('resize', resize)
    container.addEventListener('pointermove', onPointerMove)
    container.addEventListener('pointerleave', onPointerLeave)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [cardRef, containerRef])

  return <canvas ref={canvasRef} className="crystal-grid-canvas" aria-hidden="true" />
}

/**
 * Volumetric, sunlit 3D water wave canvas with subsurface scattering,
 * wave crest foam highlights, underside shadows, caustic ribbons, and glints.
 */
function WaterWaveCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = 0
    let height = 0
    let dpr = 1
    let rafId = 0
    let t = 0

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const waveY = (
      x: number,
      base: number,
      a1: number,
      f1: number,
      s1: number,
      a2: number,
      f2: number,
      s2: number,
      phase: number,
    ) =>
      base +
      Math.sin(x * f1 + t * s1 + phase) * a1 +
      Math.sin(x * f2 - t * s2 + phase * 1.65) * a2 +
      Math.cos(x * f1 * 2.1 + t * s1 * 1.3 + phase) * (a2 * 0.25)

    const drawVolumetricWave = (opts: {
      baseRatio: number
      a1: number
      f1: number
      s1: number
      a2: number
      f2: number
      s2: number
      phase: number
      colors: [string, string, string, string]
      crestAlpha: number
      crestWidth: number
      shadowUnder?: boolean
    }) => {
      const base = height * opts.baseRatio
      const step = 8

      const points: Array<{ x: number; y: number }> = []
      for (let x = -step; x <= width + step; x += step) {
        points.push({
          x,
          y: waveY(x, base, opts.a1, opts.f1, opts.s1, opts.a2, opts.f2, opts.s2, opts.phase),
        })
      }

      // Soft cast shadow behind wave crest for true 3D layering
      if (opts.shadowUnder) {
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(points[0].x, points[0].y + 8)
        for (const p of points) ctx.lineTo(p.x, p.y + 8)
        ctx.lineTo(width + step, height)
        ctx.lineTo(-step, height)
        ctx.closePath()
        ctx.shadowColor = 'rgba(14, 72, 92, 0.32)'
        ctx.shadowBlur = 22
        ctx.shadowOffsetY = -8
        ctx.fillStyle = 'rgba(14, 72, 92, 0.08)'
        ctx.fill()
        ctx.restore()
      }

      // Main volumetric water body
      ctx.beginPath()
      ctx.moveTo(points[0].x, height)
      for (const p of points) ctx.lineTo(p.x, p.y)
      ctx.lineTo(width + step, height)
      ctx.closePath()

      const grad = ctx.createLinearGradient(0, base - opts.a1 - opts.a2, 0, height)
      grad.addColorStop(0, opts.colors[0])
      grad.addColorStop(0.24, opts.colors[1])
      grad.addColorStop(0.62, opts.colors[2])
      grad.addColorStop(1, opts.colors[3])
      ctx.fillStyle = grad
      ctx.fill()

      // Glossy inner wave trough shading (gives 3D rounded barrel feel)
      ctx.beginPath()
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        if (i === 0) ctx.moveTo(p.x, p.y + 7)
        else ctx.lineTo(p.x, p.y + 7)
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)'
      ctx.lineWidth = 10
      ctx.lineJoin = 'round'
      ctx.stroke()

      // Razor-crisp sunlit foam crest highlight
      ctx.beginPath()
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        if (i === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      }
      ctx.strokeStyle = `rgba(255, 255, 255, ${opts.crestAlpha})`
      ctx.lineWidth = opts.crestWidth
      ctx.lineCap = 'round'
      ctx.stroke()
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height)

      // Layer 1: Distant sunlit mist swell
      drawVolumetricWave({
        baseRatio: 0.24,
        a1: 14, f1: 0.0044, s1: 0.34,
        a2: 6, f2: 0.0105, s2: 0.22,
        phase: 0.4,
        colors: [
          'rgba(210, 244, 250, 0.65)',
          'rgba(154, 222, 236, 0.68)',
          'rgba(92, 182, 204, 0.72)',
          'rgba(48, 138, 164, 0.85)',
        ],
        crestAlpha: 0.82,
        crestWidth: 2,
      })

      // Layer 2: Soft translucent turquoise body
      drawVolumetricWave({
        baseRatio: 0.36,
        a1: 18, f1: 0.0052, s1: -0.48,
        a2: 8, f2: 0.0112, s2: 0.32,
        phase: 1.9,
        colors: [
          'rgba(156, 228, 240, 0.72)',
          'rgba(86, 186, 208, 0.8)',
          'rgba(42, 144, 172, 0.88)',
          'rgba(26, 108, 134, 0.96)',
        ],
        crestAlpha: 0.76,
        crestWidth: 2.4,
        shadowUnder: true,
      })

      // Layer 3: Mid glossy ridge with subsurface glow
      drawVolumetricWave({
        baseRatio: 0.5,
        a1: 21, f1: 0.004, s1: 0.62,
        a2: 10, f2: 0.0094, s2: -0.36,
        phase: 3.4,
        colors: [
          'rgba(164, 232, 244, 0.84)',
          'rgba(74, 176, 202, 0.9)',
          'rgba(36, 132, 160, 0.96)',
          'rgba(18, 92, 118, 1)',
        ],
        crestAlpha: 0.88,
        crestWidth: 2.8,
        shadowUnder: true,
      })

      // Layer 4: Front rich 3D ocean-glass swell
      drawVolumetricWave({
        baseRatio: 0.64,
        a1: 19, f1: 0.0046, s1: -0.54,
        a2: 9, f2: 0.0108, s2: 0.44,
        phase: 5.1,
        colors: [
          'rgba(150, 224, 238, 0.88)',
          'rgba(52, 152, 180, 0.95)',
          'rgba(28, 116, 144, 0.99)',
          'rgba(14, 74, 98, 1)',
        ],
        crestAlpha: 0.94,
        crestWidth: 3.2,
        shadowUnder: true,
      })

      // Drifting underwater caustic highlights across front volume
      ctx.save()
      for (let i = 0; i < 4; i++) {
        const cx = ((i * width * 0.29 + t * (22 + i * 5)) % (width + 260)) - 130
        const cy = height * (0.76 + Math.sin(t * 0.9 + i * 1.7) * 0.04)
        const rx = 95 + i * 16
        const ry = 14 + Math.sin(t * 1.2 + i) * 3
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx)
        g.addColorStop(0, 'rgba(186, 244, 255, 0.22)')
        g.addColorStop(1, 'rgba(186, 244, 255, 0)')
        ctx.save()
        ctx.translate(cx, cy)
        ctx.scale(1, ry / rx)
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(0, 0, rx, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
      ctx.restore()

      // Grounding ambient shadow under the centered floating login card
      const cardShadow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.26,
        12,
        width * 0.5,
        height * 0.26,
        Math.min(260, width * 0.34),
      )
      cardShadow.addColorStop(0, 'rgba(12, 62, 78, 0.26)')
      cardShadow.addColorStop(0.55, 'rgba(16, 76, 94, 0.1)')
      cardShadow.addColorStop(1, 'rgba(16, 76, 94, 0)')
      ctx.fillStyle = cardShadow
      ctx.fillRect(0, 0, width, height * 0.65)

      if (!reducedMotion) {
        t += 0.016
        rafId = window.requestAnimationFrame(render)
      }
    }

    resize()
    render()

    window.addEventListener('resize', resize)
    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="water-wave-canvas" aria-hidden="true" />
}

export default function AuthPage() {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const rootRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLElement>(null)
  const tabPillRef = useRef<HTMLSpanElement>(null)
  const formFieldsRef = useRef<HTMLDivElement>(null)

  const [mode, setMode] = useState<AuthMode>('login')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleAvatarPick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Please pick a photo smaller than 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setAvatarUrl(String(reader.result || ''))
    reader.readAsDataURL(file)
  }

  const redirectTo = (location.state as { from?: string } | null)?.from

  // GSAP entrance, ambient buoyancy, and subtle real 3D card tilt
  useEffect(() => {
    const root = rootRef.current
    const card = cardRef.current
    if (!root) return

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
        tl.fromTo(
          '.flonix-corner-brand',
          { y: -14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.48, clearProps: 'transform,opacity' },
        )
          .fromTo(
            '.auth-card',
            { y: 38, scale: 0.92, rotateX: 8, opacity: 0 },
            {
              y: 0,
              scale: 1,
              rotateX: 0,
              opacity: 1,
              duration: 0.72,
              ease: 'back.out(1.22)',
              clearProps: 'opacity',
            },
            '-=0.3',
          )
          .fromTo(
            '.auth-logo-frame',
            { y: -22, scale: 0.58, rotation: -14, opacity: 0 },
            { y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.62, ease: 'back.out(1.7)', clearProps: 'opacity' },
            '-=0.45',
          )
          .fromTo(
            '.auth-card-title, .auth-tagline span, .auth-tabs, .auth-submit-btn, .auth-footer-switch',
            { y: 12, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.4, stagger: 0.045, clearProps: 'transform,opacity' },
            '-=0.42',
          )
          .fromTo(
            '.water-wave-canvas',
            { y: 50, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.85, ease: 'power2.out', clearProps: 'transform,opacity' },
            '-=0.72',
          )
          .fromTo(
            '.water-pin',
            { y: 52, scale: 0.35, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.74,
              stagger: 0.08,
              ease: 'elastic.out(1, 0.55)',
              clearProps: 'opacity',
            },
            '-=0.52',
          )

        // Subtle continuous 3D floating logo
        gsap.to('.auth-logo-frame', {
          y: -6,
          rotationY: 8,
          duration: 3.1,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: 0.9,
        })

        // Buoyant 3D pins + water shadows + dual concentric ripples
        FLOATING_PINS.forEach((pin) => {
          gsap.to(`.${pin.id}-inner`, {
            y: -pin.bobDistance,
            rotation: pin.tilt,
            duration: pin.duration,
            delay: pin.delay,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          })

          gsap.to(`.${pin.id}-shadow`, {
            scaleX: 0.84,
            opacity: 0.42,
            duration: pin.duration,
            delay: pin.delay,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          })

          gsap.to(`.${pin.id}-reflection`, {
            y: pin.bobDistance * 0.45,
            scaleX: 1.06,
            opacity: 0.2,
            duration: pin.duration,
            delay: pin.delay,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          })

          gsap.fromTo(
            `.${pin.id}-ripple-a`,
            { scale: 0.55, opacity: 0.82 },
            {
              scale: 2.05,
              opacity: 0,
              duration: pin.duration * 0.9,
              delay: pin.delay,
              repeat: -1,
              ease: 'power1.out',
              transformOrigin: 'center center',
            },
          )

          gsap.fromTo(
            `.${pin.id}-ripple-b`,
            { scale: 0.55, opacity: 0.65 },
            {
              scale: 2.35,
              opacity: 0,
              duration: pin.duration * 0.9,
              delay: pin.delay + pin.duration * 0.45,
              repeat: -1,
              ease: 'power1.out',
              transformOrigin: 'center center',
            },
          )
        })

        // Tactile subtle 3D parallax tilt on the card itself
        if (card) {
          gsap.set(card, { transformPerspective: 1100 })

          const onMove = (e: PointerEvent) => {
            const r = card.getBoundingClientRect()
            const nx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
            const ny = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
            gsap.to(card, {
              rotationY: gsap.utils.clamp(-1, 1, nx) * 4.2,
              rotationX: gsap.utils.clamp(-1, 1, -ny) * 3.8,
              duration: 0.55,
              ease: 'power3.out',
              overwrite: 'auto',
            })
          }

          const onLeave = () => {
            gsap.to(card, {
              rotationX: 0,
              rotationY: 0,
              duration: 0.55,
              ease: 'power3.out',
              overwrite: 'auto',
            })
          }

          card.addEventListener('pointermove', onMove)
          card.addEventListener('pointerleave', onLeave)

          return () => {
            card.removeEventListener('pointermove', onMove)
            card.removeEventListener('pointerleave', onLeave)
          }
        }
      })
    }, root)

    return () => ctx.revert()
  }, [])

  // Smooth sliding tab pill + staggered field reveal when switching Sign In / Sign Up
  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (tabPillRef.current) {
          gsap.to(tabPillRef.current, {
            xPercent: mode === 'login' ? 0 : 100,
            duration: 0.34,
            ease: 'power3.out',
          })
        }
        if (formFieldsRef.current) {
          gsap.fromTo(
            formFieldsRef.current.children,
            { y: 9, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.28, stagger: 0.04, ease: 'power2.out', clearProps: 'transform,opacity' },
          )
        }
      })
    }, rootRef)

    return () => ctx.revert()
  }, [mode])

  const handlePinSplash = (event: React.MouseEvent<HTMLButtonElement>) => {
    const inner = event.currentTarget.querySelector('.pin-body-wrap')
    const splash = event.currentTarget.querySelector('.pin-splash-ring')
    const drops = event.currentTarget.querySelectorAll('.pin-drop')
    if (inner) {
      gsap.fromTo(
        inner,
        { scale: 1 },
        { scale: 1.22, y: -10, duration: 0.18, yoyo: true, repeat: 1, ease: 'back.out(2.4)' },
      )
    }
    if (splash) {
      gsap.fromTo(
        splash,
        { scale: 0.65, opacity: 0.95 },
        { scale: 2.8, opacity: 0, duration: 0.72, ease: 'power2.out', transformOrigin: 'center center' },
      )
    }
    if (drops.length) {
      drops.forEach((drop, i) => {
        const dir = i % 2 === 0 ? -1 : 1
        gsap.fromTo(
          drop,
          { x: 0, y: 0, scale: 1, opacity: 0.95 },
          {
            x: dir * (16 + i * 7),
            y: -(18 + (i % 3) * 8),
            scale: 0.35,
            opacity: 0,
            duration: 0.56,
            ease: 'power2.out',
          },
        )
      })
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (mode === 'register' && password !== confirmPassword) {
      toast.error('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    try {
      const user =
        mode === 'login'
          ? await login(email.trim(), password)
          : await register(name.trim(), email.trim(), password, confirmPassword, {
              phone: phone.trim(),
              avatarUrl,
            })

      toast.success(
        mode === 'login' ? `Welcome back, ${user.name}` : `Account created for ${user.name}`,
      )

      if (user.role === 'admin') {
        navigate('/dashboard', { replace: true })
      } else {
        navigate(redirectTo || '/', { replace: true })
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Authentication failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div ref={rootRef} className="flonix-auth">
      {/* 3D beveled crystal diamond grid with light-blue watercolor hover outside card only */}
      <CrystalGridCanvas cardRef={cardRef} containerRef={rootRef} />

      {/* Top-left corner brand */}
      <header className="flonix-corner-brand">
        <span className="corner-logo-frame">
          <img src={flonixLogo} alt="Flonix logo" className="cropped-flonix-logo" />
        </span>
        <span className="corner-brand-name">Flonix</span>
      </header>

      {/* Main centered 3D frosted glass card */}
      <main className="auth-stage">
        <section ref={cardRef} className="auth-card" aria-label="Flonix authentication">
          <span className="auth-logo-frame" aria-hidden="true">
            <img src={flonixLogo} alt="" className="cropped-flonix-logo" />
          </span>

          <h1 className="auth-card-title">Flonix</h1>

          <p className="auth-tagline">
            <span className="tagline-report">Report it.</span>{' '}
            <span className="tagline-track">Track it.</span>{' '}
            <span className="tagline-fix">Fix it.</span>
          </p>

          <div className="auth-tabs" role="tablist" aria-label="Choose authentication mode">
            <span ref={tabPillRef} className="auth-tab-pill" aria-hidden="true" />
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => setMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab-btn ${mode === 'register' ? 'active' : ''}`}
              onClick={() => setMode('register')}
            >
              Sign Up
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div ref={formFieldsRef} className={`auth-fields ${mode === 'register' ? 'is-signup' : ''}`}>
              {mode === 'register' && (
                <div className="auth-signup-row">
                  <label className="auth-avatar-picker" title="Add profile photo (optional)">
                    <input type="file" accept="image/*" className="sr-only" onChange={handleAvatarPick} />
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Selected avatar" />
                    ) : (
                      <FiCamera size={16} aria-hidden="true" />
                    )}
                  </label>
                  <label className="auth-field" style={{ flex: 1 }}>
                    <span className="auth-label">Full Name</span>
                    <div className="auth-input-box">
                      <FiUser className="auth-input-icon" aria-hidden="true" />
                      <input
                        type="text"
                        required
                        minLength={2}
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                      />
                    </div>
                  </label>
                </div>
              )}

              {mode === 'register' && (
                <label className="auth-field">
                  <span className="auth-label">Phone <em className="auth-optional">(optional)</em></span>
                  <div className="auth-input-box">
                    <FiPhone className="auth-input-icon" aria-hidden="true" />
                    <input
                      type="tel"
                      placeholder="+92 300 1234567"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                    />
                  </div>
                </label>
              )}

              <label className="auth-field">
                <span className="auth-label">Email Address</span>
                <div className="auth-input-box">
                  <FiMail className="auth-input-icon" aria-hidden="true" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>
              </label>

              <div className={mode === 'register' ? 'auth-password-grid' : ''}>
                <label className="auth-field">
                  <span className="auth-label">Password</span>
                  <div className="auth-input-box">
                    <FiLock className="auth-input-icon" aria-hidden="true" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={mode === 'register' ? 6 : 1}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      placeholder={mode === 'register' ? 'Min 6 chars' : 'Enter password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPass((prev) => !prev)}
                    >
                      {showPass ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                    </button>
                  </div>
                </label>

                {mode === 'register' && (
                  <label className="auth-field">
                    <span className="auth-label">Confirm Password</span>
                    <div className="auth-input-box">
                      <FiLock className="auth-input-icon" aria-hidden="true" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        placeholder="Re-enter"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                      />
                    </div>
                  </label>
                )}
              </div>

              {mode === 'login' && (
                <div className="auth-meta-row">
                  <button
                    type="button"
                    className="auth-forgot-link"
                    onClick={() =>
                      toast.info('Contact your Flonix admin to reset your password.')
                    }
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>

            <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
              <span>
                {isSubmitting ? 'Please wait...' : mode === 'login' ? 'Login' : 'Sign Up'}
              </span>
              {!isSubmitting && <FiArrowRight size={16} aria-hidden="true" />}
            </button>
          </form>

          <p className="auth-footer-switch">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              className="auth-switch-link"
              onClick={() => setMode((prev) => (prev === 'login' ? 'register' : 'login'))}
            >
              {mode === 'login' ? 'Sign Up' : 'Login'}
            </button>
          </p>
        </section>
      </main>

      {/* Volumetric 3D layered animated ocean waves */}
      <WaterWaveCanvas />

      {/* Sculpted 3D floating location pins with contact shadows, reflections, ripples & splash drops */}
      <div className="water-pins-layer" aria-hidden="true">
        {FLOATING_PINS.map((pin) => (
          <button
            key={pin.id}
            type="button"
            tabIndex={-1}
            className={pin.className}
            onClick={handlePinSplash}
          >
            <span className={`pin-body-wrap ${pin.id}-inner`}>
              <MapPin3D pin={pin} />
            </span>
            <span className={`pin-contact-shadow ${pin.id}-shadow`} />
            <span className={`pin-reflection ${pin.id}-reflection`}>
              <MapPin3D pin={pin} suffix="-ref" />
            </span>
            <span className={`pin-ripple ${pin.id}-ripple-a`} />
            <span className={`pin-ripple ${pin.id}-ripple-b`} />
            <span className="pin-splash-ring" />
            <span className="pin-drop" />
            <span className="pin-drop" />
            <span className="pin-drop" />
            <span className="pin-drop" />
          </button>
        ))}
      </div>
    </div>
  )
}
