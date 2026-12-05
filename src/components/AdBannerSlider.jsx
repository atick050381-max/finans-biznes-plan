import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Megaphone, Phone, ArrowRight, Sparkles } from 'lucide-react'
import { useI18n } from '../i18n'
import { CONTACT_PHONE_HREF, getHubData } from '../data/businessHubData'

const THEME_CLASSES = {
  navy: 'from-[#0F2544] to-[#005049]',
  emerald: 'from-[#003825] to-[#006C4A]',
  slate: 'from-[#001028] to-[#0F2544]',
  teal: 'from-[#0F2544] via-[#005049] to-[#006C4A]',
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
      className="relative overflow-hidden rounded-2xl shadow-md"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label={hub.adBadge}
    >
      <div
        className={`relative bg-gradient-to-br ${bgClass} px-5 py-6 text-white transition-all duration-300 sm:px-7 sm:py-7`}
      >
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#002B27] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#89F5E7]">
                <Megaphone className="h-3 w-3" />
                <span>{current.tag}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1 text-[11px] font-semibold text-[#D6E3FF]">
                <Sparkles className="h-3 w-3 text-[#68DBA9]" />
                <span>{current.badgeMetric}</span>
              </span>
            </div>

            <h3 className="text-[18px] font-bold tracking-[-0.2px] leading-snug text-white sm:text-[22px]">
              {current.title}
            </h3>
            <p className="text-[13px] leading-[21px] text-[#D6E3FF] sm:text-[14px]">
              {current.subtitle}
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 shrink-0 lg:items-end">
            {current.ctaType === 'phone' ? (
              <a
                href={CONTACT_PHONE_HREF}
                className="inline-flex items-center gap-2 rounded-xl bg-[#006C4A] px-5 py-3 text-[13px] font-semibold text-white shadow-md transition-colors duration-150 hover:bg-[#003825] tabular-nums"
              >
                <Phone className="h-4 w-4" />
                <span className="font-mono">{current.ctaLabel}</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenNews}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-[13px] font-semibold text-[#0F2544] shadow-sm transition-colors duration-150 hover:bg-[#F2F4F6] cursor-pointer"
              >
                <span>{current.ctaLabel}</span>
                <ArrowRight className="h-4 w-4 text-[#006C4A]" />
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 cursor-pointer"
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
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === index ? 'w-6 bg-[#68DBA9]' : 'w-2 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={goNext}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 cursor-pointer"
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
