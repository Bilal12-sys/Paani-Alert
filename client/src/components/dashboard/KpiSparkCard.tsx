import { useEffect, useId, useRef, type ReactNode } from 'react'
import { gsap } from 'gsap'

export type KpiTone = 'teal' | 'sky' | 'coral' | 'emerald'

interface KpiSparkCardProps {
  label: string
  value: number
  subtext: string
  tone: KpiTone
  icon: ReactNode
  sparkPoints: number[]
  delay?: number
}

const STROKE_MAP: Record<KpiTone, string> = {
  teal: '#1f7a8c',
  sky: '#3470a3',
  coral: '#d96467',
  emerald: '#3f9872',
}

function buildSmoothPath(points: number[], width: number, height: number, pad = 6): {
  line: string
  area: string
  lastX: number
  lastY: number
} {
  const safe = points.length >= 2 ? points : [0, 0]
  const max = Math.max(...safe, 1)
  const min = Math.min(...safe, 0)
  const span = Math.max(max - min, 1)

  const coords = safe.map((val, idx) => {
    const x = pad + (idx / (safe.length - 1)) * (width - pad * 2)
    const norm = (val - min) / span
    const y = height - pad - norm * (height - pad * 2)
    return { x, y }
  })

  let line = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i === 0 ? i : i - 1]
    const p1 = coords[i]
    const p2 = coords[i + 1]
    const p3 = coords[i + 2 < coords.length ? i + 2 : i + 1]

    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6

    line += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }

  const last = coords[coords.length - 1]
  const area = `${line} L ${last.x.toFixed(2)} ${height} L ${coords[0].x.toFixed(2)} ${height} Z`

  return { line, area, lastX: last.x, lastY: last.y }
}

export default function KpiSparkCard({
  label,
  value,
  subtext,
  tone,
  icon,
  sparkPoints,
  delay = 0,
}: KpiSparkCardProps) {
  const cardRef = useRef<HTMLElement>(null)
  const numRef = useRef<HTMLElement>(null)
  const lineRef = useRef<SVGPathElement>(null)
  const areaRef = useRef<SVGPathElement>(null)
  const dotRef = useRef<SVGCircleElement>(null)
  const pulseRef = useRef<SVGCircleElement>(null)
  const prevValueRef = useRef(0)
  const gradId = useId().replace(/:/g, '')

  const width = 108
  const height = 46
  const stroke = STROKE_MAP[tone]
  const { line, area, lastX, lastY } = buildSmoothPath(sparkPoints, width, height)

  // Odometer count-up animation whenever value changes
  useEffect(() => {
    const numEl = numRef.current
    if (!numEl) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const counter = { val: prevValueRef.current }
      gsap.to(counter, {
        val: value,
        duration: 1.05,
        delay: prevValueRef.current === 0 ? delay + 0.18 : 0,
        ease: 'power3.out',
        snap: { val: 1 },
        onUpdate: () => {
          numEl.textContent = Math.round(counter.val).toLocaleString()
        },
        onComplete: () => {
          prevValueRef.current = value
        },
      })
    })
    mm.add('(prefers-reduced-motion: reduce)', () => {
      numEl.textContent = value.toLocaleString()
      prevValueRef.current = value
    })

    return () => mm.revert()
  }, [value, delay])

  // Sparkline stroke draw + area fade + pulsing end node
  useEffect(() => {
    const pathEl = lineRef.current
    const areaEl = areaRef.current
    const dotEl = dotRef.current
    const pulseEl = pulseRef.current
    if (!pathEl) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const length = pathEl.getTotalLength()
      gsap.set(pathEl, { strokeDasharray: length, strokeDashoffset: length })
      gsap.to(pathEl, {
        strokeDashoffset: 0,
        duration: 1.15,
        delay: delay + 0.22,
        ease: 'power2.inOut',
      })

      if (areaEl) {
        gsap.fromTo(
          areaEl,
          { opacity: 0 },
          { opacity: 1, duration: 0.9, delay: delay + 0.45, ease: 'power2.out' },
        )
      }

      if (dotEl) {
        gsap.fromTo(
          dotEl,
          { scale: 0, opacity: 0, transformOrigin: 'center center' },
          {
            scale: 1,
            opacity: 1,
            duration: 0.45,
            delay: delay + 1.05,
            ease: 'back.out(2)',
          },
        )
      }

      if (pulseEl) {
        gsap.fromTo(
          pulseEl,
          { attr: { r: 3 }, opacity: 0.75 },
          {
            attr: { r: 10 },
            opacity: 0,
            duration: 1.75,
            delay: delay + 1.15,
            repeat: -1,
            ease: 'power2.out',
          },
        )
      }
    })

    return () => mm.revert()
  }, [line, delay])

  // Subtle 3D tilt + magnetic cursor glare
  useEffect(() => {
    const card = cardRef.current
    if (!card) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference) and (hover: hover)', () => {
      const yMove = gsap.quickTo(card, 'y', { duration: 0.3, ease: 'power2.out' })

      gsap.set(card, { transformPerspective: 850 })

      const handleMove = (e: PointerEvent) => {
        const rect = card.getBoundingClientRect()
        const px = (e.clientX - rect.left) / rect.width
        const py = (e.clientY - rect.top) / rect.height
        card.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`)
        card.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`)
        gsap.to(card, {
          rotationX: (0.5 - py) * 7,
          rotationY: (px - 0.5) * 9,
          duration: 0.35,
          ease: 'power2.out',
          overwrite: 'auto',
        })
        yMove(-4)
      }

      const handleLeave = () => {
        gsap.to(card, {
          rotationX: 0,
          rotationY: 0,
          duration: 0.35,
          ease: 'power2.out',
          overwrite: 'auto',
        })
        yMove(0)
      }

      card.addEventListener('pointermove', handleMove)
      card.addEventListener('pointerleave', handleLeave)
      return () => {
        card.removeEventListener('pointermove', handleMove)
        card.removeEventListener('pointerleave', handleLeave)
      }
    })

    return () => mm.revert()
  }, [])

  return (
    <article ref={cardRef} className="pd-kpi-card">
      <div className="pd-kpi-head">
        <span className="pd-kpi-label">{label}</span>
        <span className={`pd-kpi-badge ${tone}`} aria-hidden="true">
          {icon}
        </span>
      </div>

      <div className="pd-kpi-body">
        <div className="pd-kpi-metrics">
          <strong ref={numRef} className="pd-kpi-value">
            {value.toLocaleString()}
          </strong>
          <span className={`pd-kpi-sub ${tone}`}>{subtext}</span>
        </div>

        <svg
          className="pd-sparkline"
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
              <stop offset="100%" stopColor={stroke} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path ref={areaRef} d={area} fill={`url(#${gradId})`} />
          <path
            ref={lineRef}
            d={line}
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle ref={pulseRef} cx={lastX} cy={lastY} r="3" fill={stroke} opacity="0" />
          <circle ref={dotRef} cx={lastX} cy={lastY} r="3.4" fill={stroke} />
        </svg>
      </div>
    </article>
  )
}
