import { useMemo, useState } from 'react'
import {
  Newspaper,
  Landmark,
  Award,
  Search,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Phone,
  Megaphone,
  CheckCircle2,
} from 'lucide-react'
import { useI18n } from '../i18n'
import { CONTACT_PHONE_HREF, getHubData } from '../data/businessHubData'

const CAT_STYLES = {
  decree: {
    badge: 'bg-[#EFF6FF] text-[#17345E] border-[#BFDBFE]',
    icon: Landmark,
  },
  incentive: {
    badge: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
    icon: Award,
  },
  tax: {
    badge: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
    icon: Newspaper,
  },
}

export default function NewsHubTab() {
  const { locale } = useI18n()
  const hub = getHubData(locale)
  const [activeCat, setActiveCat] = useState('all')
  const [query, setQuery] = useState('')
  const [expandedId, setExpandedId] = useState('pf-213')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return hub.newsItems.filter((item) => {
      if (activeCat !== 'all' && item.category !== activeCat) return false
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.docNumber.toLowerCase().includes(q) ||
        item.details.some((d) => d.toLowerCase().includes(q))
      )
    })
  }, [hub.newsItems, activeCat, query])

  const filters = [
    { id: 'all', label: hub.newsHub.allFilter },
    { id: 'decree', label: hub.newsHub.catLabels.decree },
    { id: 'incentive', label: hub.newsHub.catLabels.incentive },
    { id: 'tax', label: hub.newsHub.catLabels.tax },
  ]

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#0F2342]">{hub.newsHub.title}</h2>
          <p className="mt-0.5 text-sm text-[#64748B]">{hub.newsHub.subtitle}</p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={hub.newsHub.searchPlaceholder}
            className="w-full rounded-xl border border-[#DCE3EE] bg-white py-2 pl-9 pr-3 text-xs text-[#0F2342] outline-none focus:border-[#0D9468] focus:ring-4 focus:ring-[#0D9468]/15"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setActiveCat(f.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              activeCat === f.id
                ? 'bg-[#0F2342] text-white shadow-xs'
                : 'border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F2342]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Content + Ad Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cards List */}
        <div className="space-y-4 lg:col-span-8">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#64748B]">
              {hub.newsHub.emptySearch}
            </div>
          ) : (
            filtered.map((item) => {
              const style = CAT_STYLES[item.category] || CAT_STYLES.tax
              const Icon = style.icon
              const isOpen = expandedId === item.id

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)] transition hover:border-[#CBD5E1]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${style.badge}`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{hub.newsHub.catLabels[item.category]}</span>
                      </span>
                      <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-extrabold text-[#0F2342]">
                        {item.docNumber}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#64748B] tabular-nums">
                      {item.date}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-[#0F2342] leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569] sm:text-[13px]">
                    {item.summary}
                  </p>

                  {isOpen && (
                    <div className="mt-4 rounded-xl border border-[#EDF2F7] bg-[#F8FAFC] p-4 space-y-2.5">
                      {item.details.map((bullet, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-[#334155] leading-relaxed">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D9468]" />
                          <span>{bullet}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : item.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#17345E] transition hover:text-[#0D9468] cursor-pointer"
                    >
                      <span>{isOpen ? hub.newsHub.hideDetails : hub.newsHub.moreDetails}</span>
                      {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>

                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline"
                    >
                      <span>{hub.newsHub.sourceLink}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </article>
              )
            })
          )}
        </div>

        {/* Sticky Advertising Web-Banner Sidebar */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="sticky top-36 rounded-2xl bg-gradient-to-br from-[#0F2342] via-[#132D54] to-[#0E3B43] p-5 text-white shadow-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] font-extrabold text-[#A7F3D0]">
              <Megaphone className="h-3 w-3" />
              <span>{hub.adBadge}</span>
            </span>
            <h3 className="mt-3 text-base font-extrabold leading-snug">
              {hub.newsHub.adSideTitle}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
              {hub.newsHub.adSideText}
            </p>
            <a
              href={CONTACT_PHONE_HREF}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D9468] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#059669] tabular-nums"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>{hub.newsHub.adSideBtn}</span>
            </a>
          </div>
        </aside>
      </div>
    </div>
  )
}
