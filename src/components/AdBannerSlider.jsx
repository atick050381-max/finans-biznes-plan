import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Megaphone, Phone, ArrowRight, Sparkles } from 'lucide-react'
import { useI18n } from '../i18n'
import { CONTACT_PHONE_HREF, getHubData } from '../data/businessHubData'

const THEME_CLASSES = {
  navy: 'from-[#0F2342] via-[#17345E] to-[#0E3B43]',
  emerald: 'from-[#064E3B] via-[#065F46] to-[#0F2342]',
  slate: 'from-[#1E293B] via-[#0F2342] to-[#1E3A5F]',
  teal: 'from-[#0F2342] via-[#115E59] to-[#0D9468]',
}

export default function AdBannerSlider({ onOpenNews }) {
  const { locale } = useI18n()
  const hub = getHubData(locale)
  const slides = hub.adSlides
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused || slides.length <= 1) return
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length)
    }, 6500)
    return () => window.clearInterval(timer)
  }, [paused, slides.length])

  const current = slides[index % slides.length]
  const bgClass = THEME_CLASSES[current.theme] || THEME_CLASSES.navy

  const goPrev = () => setIndex((prev) => (prev - 1 + slides.length) % slides.length)
  const goNext = () => setIndex((prev) => (prev + 1) % slides.length)

  return (
    <section
      className="relative overflow-hidden rounded-2xl border border-[#DCE3EE] shadow-xs"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label={hub.adBadge}
    >
      <div
        className={`relative bg-gradient-to-r ${bgClass} px-5 py-6 text-white transition-all duration-500 sm:px-7 sm:py-7`}
      >
        {/* Subtle decorative circles */}
        <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-[#34D399]/10 blur-2xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Left Slide Content */}
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-[#A7F3D0]">
                <Megaphone className="h-3 w-3" />
                <span>{current.tag}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0D9468]/30 px-2.5 py-1 text-[10px] font-bold text-[#D1FAE5]">
                <Sparkles className="h-3 w-3" />
                <span>{current.badgeMetric}</span>
              </span>
            </div>

            <h3 className="text-lg font-extrabold tracking-tight leading-snug sm:text-xl">
              {current.title}
            </h3>
            <p className="text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
              {current.subtitle}
            </p>
          </div>

          {/* Right CTA & Controls */}
          <div className="flex flex-col items-start gap-3 lg:items-end shrink-0">
            {current.ctaType === 'phone' ? (
              <a
                href={CONTACT_PHONE_HREF}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0D9468] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#059669] active:scale-[0.98] sm:text-sm tabular-nums"
              >
                <Phone className="h-4 w-4" />
                <span>{current.ctaLabel}</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenNews}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#0F2342] shadow-sm transition hover:bg-[#F1F5F9] active:scale-[0.98] cursor-pointer sm:text-sm"
              >
                <span>{current.ctaLabel}</span>
                <ArrowRight className="h-4 w-4 text-[#0D9468]" />
              </button>
            )}

            {/* Slider Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
                aria-label="Previous slide"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1.5 px-1">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setIndex(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === index ? 'w-6 bg-[#34D399]' : 'w-2 bg-white/30 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={goNext}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
                aria-label="Next slide"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
