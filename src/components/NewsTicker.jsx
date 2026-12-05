import { Radio, Phone } from 'lucide-react'
import { useI18n } from '../i18n'
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_HREF, getHubData } from '../data/businessHubData'

export default function NewsTicker({ onOpenNews }) {
  const { locale } = useI18n()
  const hub = getHubData(locale)
  const items = hub.tickerItems

  return (
    <div className="border-b border-[#C4C6CF]/70 bg-[#F2F4F6] text-[#191C1E]">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 sm:px-6">
        <button
          type="button"
          onClick={onOpenNews}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0F2544] px-3 py-1 text-[11px] font-semibold tracking-wide text-white transition-colors duration-150 hover:bg-[#006C4A] cursor-pointer"
        >
          <Radio className="h-3 w-3 text-[#68DBA9]" />
          <span>{hub.tickerBadge}</span>
        </button>

        <div className="fin-marquee-wrap relative flex-1 overflow-hidden">
          <div className="fin-marquee-track items-center gap-8 text-[13px] font-medium text-[#191C1E]">
            {[...items, ...items].map((headline, idx) => (
              <button
                key={idx}
                type="button"
                onClick={onOpenNews}
                className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap transition-colors duration-150 hover:text-[#006C4A] cursor-pointer"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#006C4A]" />
                <span>{headline}</span>
              </button>
            ))}
          </div>
        </div>

        <a
          href={CONTACT_PHONE_HREF}
          className="hidden shrink-0 items-center gap-1.5 rounded-full bg-[#BEFFDC] px-3 py-1 font-mono text-[12px] font-medium text-[#003825] transition-colors duration-150 hover:bg-[#006C4A] hover:text-white md:inline-flex tabular-nums"
        >
          <Phone className="h-3 w-3" />
          <span>{CONTACT_PHONE_DISPLAY}</span>
        </a>
      </div>
    </div>
  )
}
