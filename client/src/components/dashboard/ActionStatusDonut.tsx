import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'

interface ActionStatusDonutProps {
  newCount: number
  inProgressCount: number
  fixedCount: number
}

interface DonutSlice {
  key: 'new' | 'progress' | 'fixed'
  label: string
  subtitle: string
  count: number
  pct: number
  color: string
  dashLength: number
  dashOffset: number
}

export default function ActionStatusDonut({
  newCount,
  inProgressCount,
  fixedCount,
}: ActionStatusDonutProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const totalRef = useRef<HTMLSpanElement>(null)
  const [hoveredKey, setHoveredKey] = useState<DonutSlice['key'] | null>(null)

  const total = newCount + inProgressCount + fixedCount
  const size = 156
  const strokeWidth = 22
  const radius = (size - strokeWidth) / 2 - 4
  const circumference = 2 * Math.PI * radius
  const gap = total > 0 ? 3 : 0

  const slices = useMemo<DonutSlice[]>(() => {
    const raw = [
      {
        key: 'new' as const,
        label: 'New',
        subtitle: 'Awaiting triage',
        count: newCount,
        color: '#4ea1d3',
      },
      {
        key: 'progress' as const,
        label: 'In Progress',
        subtitle: 'Ocean teal crew',
        count: inProgressCount,
        color: '#1f7a8c',
      },
      {
        key: 'fixed' as const,
        label: 'Fixed',
        subtitle: 'Verified resolved',
        count: fixedCount,
        color: '#5ec09c',
      },
    ]

    let cursor = 0
    return raw.map((item) => {
      const ratio = total > 0 ? item.count / total : 0
      const pct = total > 0 ? Math.round(ratio * 100) : 0
      const rawLength = ratio * circumference
      const dashLength = rawLength > gap ? rawLength - gap : rawLength
      const dashOffset = -cursor
      cursor += rawLength
      return {
        ...item,
        pct,
        dashLength,
        dashOffset,
      }
    })
  }, [newCount, inProgressCount, fixedCount, total, circumference, gap])

  // Animate donut arc sweep on mount / data change
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const segs = wrap.querySelectorAll<SVGCircleElement>('.pd-donut-segment')
      segs.forEach((seg, idx) => {
        const targetLen = Number(seg.dataset.targetLen || 0)
        gsap.fromTo(
          seg,
          { strokeDasharray: `0 ${circumference}` },
          {
            strokeDasharray: `${targetLen} ${circumference}`,
            duration: 0.95,
            delay: 0.25 + idx * 0.14,
            ease: 'power3.out',
          },
        )
      })
    })

    return () => mm.revert()
  }, [slices, circumference])

  const activeSlice = slices.find((s) => s.key === hoveredKey) ?? null
  const displayValue = activeSlice ? activeSlice.count : total
  const displayCaption = activeSlice ? activeSlice.label : 'Total'

  // Animate center readout smoothly on hover or total update
  useEffect(() => {
    const el = totalRef.current
    if (!el) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const fromVal = Number(el.dataset.currentVal ?? 0)
      const obj = { val: fromVal }
      gsap.to(obj, {
        val: displayValue,
        duration: 0.45,
        ease: 'power2.out',
        snap: { val: 1 },
        onUpdate: () => {
          el.textContent = String(Math.round(obj.val))
        },
        onComplete: () => {
          el.dataset.currentVal = String(displayValue)
        },
      })
    })
    mm.add('(prefers-reduced-motion: reduce)', () => {
      el.textContent = String(displayValue)
      el.dataset.currentVal = String(displayValue)
    })
    return () => mm.revert()
  }, [displayValue])

  return (
    <div ref={wrapRef} className="pd-donut-layout">
      <div className="pd-donut-wrap">
        <svg className="pd-donut-svg" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Resolution progress donut chart">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#ebf2f3"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            slices.map((slice) => {
              const isActive = hoveredKey === slice.key
              const isDimmed = hoveredKey !== null && !isActive
              if (slice.count === 0) return null
              return (
                <circle
                  key={slice.key}
                  className="pd-donut-segment"
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={isActive ? strokeWidth + 5 : strokeWidth}
                  strokeDasharray={`${slice.dashLength} ${circumference}`}
                  strokeDashoffset={slice.dashOffset}
                  strokeLinecap="butt"
                  data-target-len={slice.dashLength}
                  style={{
                    opacity: isDimmed ? 0.35 : 1,
                    filter: isActive ? 'drop-shadow(0 0 8px rgba(31,122,140,0.35))' : 'none',
                  }}
                  onMouseEnter={() => setHoveredKey(slice.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                />
              )
            })}
        </svg>

        <div className="pd-donut-center">
          <span
            ref={totalRef}
            className="pd-donut-total"
            style={{ color: activeSlice ? activeSlice.color : undefined }}
          >
            {displayValue}
          </span>
          <span className="pd-donut-caption">{displayCaption}</span>
        </div>
      </div>

      <div className="pd-donut-legend" role="list">
        {slices.map((slice) => (
          <div
            key={slice.key}
            role="listitem"
            className={`pd-legend-row ${hoveredKey === slice.key ? 'active' : ''}`}
            onMouseEnter={() => setHoveredKey(slice.key)}
            onMouseLeave={() => setHoveredKey(null)}
          >
            <div className="pd-legend-left">
              <span
                className="pd-legend-dot"
                style={{ background: slice.color }}
                aria-hidden="true"
              />
              <div className="pd-legend-text">
                <strong>{slice.label}</strong>
                <span>{slice.subtitle}</span>
              </div>
            </div>
            <div className="pd-legend-right">
              <strong>{slice.pct}%</strong>
              <span>{slice.count} {slice.count === 1 ? 'report' : 'reports'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
