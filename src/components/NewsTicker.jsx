import { Radio, Phone } from 'lucide-react'
import { useI18n } from '../i18n'
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_HREF, getHubData } from '../data/businessHubData'

export default function NewsTicker({ onOpenNews }) {
  const { locale } = useI18n()
  const hub = getHubData(locale)
  const items = hub.tickerItems

  return (
    <div className="border-b border-[#DCE3EE] bg-[#0B1C36] text-white">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-1.5 sm:px-6">
        {/* Left Live Badge */}
        <button
          type="button"
          onClick={onOpenNews}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#0D9468] px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-white transition hover:bg-[#059669] cursor-pointer"
        >
          <Radio className="h-3 w-3 animate-pulse" />
          <span>{hub.tickerBadge}</span>
        </button>

        {/* Scrolling Marquee */}
        <div className="fin-marquee-wrap relative flex-1 overflow-hidden">
          <div className="fin-marquee-track items-center gap-8 text-xs font-medium text-[#E2E8F0]">
            {[...items, ...items].map((headline, idx) => (
              <button
                key={idx}
                type="button"
                onClick={onOpenNews}
                className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap transition hover:text-[#6EE7B7] cursor-pointer"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                <span>{headline}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Clickable Phone */}
        <a
          href={CONTACT_PHONE_HREF}
          className="hidden shrink-0 items-center gap-1.5 rounded-md border border-white/15 bg-white/8 px-2.5 py-1 text-[11px] font-bold text-[#A7F3D0] transition hover:bg-[#0D9468] hover:text-white md:inline-flex tabular-nums"
        >
          <Phone className="h-3 w-3" />
          <span>{CONTACT_PHONE_DISPLAY}</span>
        </a>
      </div>
    </div>
  )
}
