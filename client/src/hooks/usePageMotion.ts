import { useEffect, type RefObject } from 'react'
import { gsap } from 'gsap'

/**
 * Choreographed GSAP entrance animations for any page or section.
 * Elements marked with `[data-animate]` slide & spring into view smoothly.
 * Respects `prefers-reduced-motion: reduce` automatically via `gsap.matchMedia()`.
 */
export function usePageMotion(
  containerRef: RefObject<HTMLElement | null>,
  deps: unknown[] = [],
) {
  useEffect(() => {
    const scope = containerRef.current
    if (!scope) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const blocks = scope.querySelectorAll('[data-animate]')
      const cards = scope.querySelectorAll('[data-animate-card]')

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

      if (blocks.length) {
        tl.fromTo(
          blocks,
          { y: 24, opacity: 0, scale: 0.98 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.58,
            stagger: 0.08,
            clearProps: 'transform,opacity',
          },
        )
      }

      if (cards.length) {
        tl.fromTo(
          cards,
          { y: 18, opacity: 0, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.45,
            stagger: 0.055,
            ease: 'back.out(1.25)',
            clearProps: 'transform,opacity',
          },
          blocks.length ? '-=0.35' : 0,
        )
      }
    })

    return () => mm.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
