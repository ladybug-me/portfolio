import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { usePalette } from '../../theme/palettes'
import { getPinnedOverflow, syncPinnedOverflow } from '../../utils/scrollPan'

gsap.registerPlugin(ScrollTrigger)

interface KineticTextScrubProps {
  className?: string
}

const LINES = [
  'WE GO DEEPER',
  'WE PUSH HARDER',
  'WE CONQUER IT',
  'FROM SILICON',
  'TO SOFTWARE',
  'EVERY LAYER',
  'MATTERS'
]

export function KineticTextScrub({ className = '' }: KineticTextScrubProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const didMountRef = useRef(false)
  const palette = usePalette()
  const fullText = LINES.join(' ')

  useGSAP(
    () => {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (prefersReducedMotion || !containerRef.current) return

      const container = containerRef.current
      const chars = container.querySelectorAll<HTMLElement>('.about-char')
      const baseLayers = container.querySelectorAll<HTMLElement>('.about-char-base')
      const midLayers = container.querySelectorAll<HTMLElement>('.about-char-mid')
      const primaryLayers = container.querySelectorAll<HTMLElement>('.about-char-primary')
      if (!chars.length) return

      const getPinDistance = () => {
        const width = window.innerWidth
        if (width < 480) return 1150
        if (width < 992) return 1550
        return 2200
      }

      // Compositor-only setup: transform on outer char, opacity crossfade on color layers (zero paint)
      gsap.set(chars, {
        scale: 1,
        rotation: 0,
        transformOrigin: 'center center',
        backfaceVisibility: 'hidden',
      })
      gsap.set(baseLayers, { opacity: 1 })
      gsap.set([midLayers, primaryLayers], { opacity: 0 })

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: 'top top',
          end: () => `+=${getPinDistance() + getPinnedOverflow(container)}`,
          pin: true,
          pinSpacing: true,
          scrub: window.innerWidth < 992 ? 0.6 : 0.75,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            syncPinnedOverflow(container, innerRef.current, self.progress)
          },
          onRefresh: (self) => {
            syncPinnedOverflow(container, innerRef.current, self.progress, true)
          },
        },
      })

      const totalChars = chars.length
      const letterAnimSpan = 85

      chars.forEach((char, i) => {
        const startTime = (i / totalChars) * letterAnimSpan
        const base = baseLayers[i]
        const mid = midLayers[i]
        const primary = primaryLayers[i]

        // Stage 1: Active Wave - Scale 1.15, Random ±4 deg tilt, fade mid layer on top of solid white base
        tl.to(
          char,
          {
            scale: 1.15,
            rotation: () => gsap.utils.random(-4, 4),
            duration: 3.5,
            ease: 'power1.out',
          },
          startTime
        ).fromTo(
          mid,
          { opacity: 0 },
          { opacity: 1, duration: 3.5, ease: 'power1.out' },
          startTime
        )

        // Stage 2: Settle into primary accent on top of mid layer (zero alpha dip), then clean up underlying layers
        tl.to(
          char,
          {
            scale: 1,
            rotation: 0,
            duration: 3.5,
            ease: 'power1.inOut',
          },
          startTime + 3.5
        )
          .fromTo(
            primary,
            { opacity: 0 },
            { opacity: 1, duration: 3.5, ease: 'power1.inOut' },
            startTime + 3.5
          )
          .fromTo(
            base,
            { opacity: 1 },
            { opacity: 0, duration: 1.0, ease: 'none', immediateRender: false },
            startTime + 3.5
          )
          .fromTo(
            mid,
            { opacity: 1 },
            { opacity: 0, duration: 0.5, ease: 'none', immediateRender: false },
            startTime + 6.5
          )
      })

      // Brief hold at 100% illumination before unpinning
      tl.to({}, { duration: 6 })

      if (didMountRef.current) {
        ScrollTrigger.sort()
        ScrollTrigger.refresh()
      }
      didMountRef.current = true
    },
    { scope: containerRef, dependencies: [fullText] }
  )

  return (
    <section
      ref={containerRef}
      id="statement"
      className={`relative h-screen w-full flex flex-col items-center overflow-clip border-t border-white/5 px-2 sm:px-4 ${className}`}
    >
      {/* Accessible readable text for assistive technologies */}
      <p className="sr-only">{fullText}</p>

      {/* Monumental scrubbed kinetic letter stream */}
      <div ref={innerRef} className="w-full my-auto py-8 flex flex-col items-center justify-center text-center will-change-transform">
        <p
          aria-hidden="true"
          className="font-black tracking-tight sm:tracking-tighter text-center select-none uppercase w-full flex flex-col items-center justify-center"
          style={{
            fontSize: 'clamp(1.75rem, min(7.2vw, 10.2vh), 7.2rem)',
            lineHeight: 1.08,
          }}
        >
          {LINES.map((line, lineIdx) => (
            <span key={lineIdx} className="block whitespace-nowrap">
              {line.split(' ').map((word, wordIdx) => (
                <span key={wordIdx} className="inline-block whitespace-nowrap mr-[0.28em]">
                  {word.split('').map((char, charIdx) => (
                    <span
                      key={`${lineIdx}-${wordIdx}-${charIdx}-${char}`}
                      className="about-char relative inline-block will-change-transform"
                      style={{
                        transformOrigin: 'center center',
                        backfaceVisibility: 'hidden',
                      }}
                    >
                      <span className="about-char-base inline-block text-white">{char}</span>
                      <span
                        aria-hidden="true"
                        className="about-char-mid pointer-events-none absolute inset-0 inline-block opacity-0"
                        style={{ color: palette.mid }}
                      >
                        {char}
                      </span>
                      <span
                        aria-hidden="true"
                        className="about-char-primary pointer-events-none absolute inset-0 inline-block opacity-0"
                        style={{ color: palette.primary }}
                      >
                        {char}
                      </span>
                    </span>
                  ))}
                </span>
              ))}
            </span>
          ))}
        </p>
      </div>
    </section>
  )
}
