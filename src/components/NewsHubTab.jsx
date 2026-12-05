import { useMemo, useState } from 'react'
import {
  Search,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Phone,
  Megaphone,
  CheckCircle2,
  Calendar,
} from 'lucide-react'
import { useI18n } from '../i18n'
import { CONTACT_PHONE_HREF, getHubData } from '../data/businessHubData'

const OFFICIAL_PORTALS = [
  { href: 'https://lex.uz', title: 'Lex.uz — Нызамшылық базасы', latn: 'Lex.uz — Nızamshılıq bazası', uz: 'Lex.uz — Qonunchilik bazasi', ru: 'Lex.uz — База законодательства' },
  { href: 'https://soliq.uz', title: 'Soliq.uz — Салық комитети', latn: 'Soliq.uz — Salıq komiteti', uz: 'Soliq.uz — Soliq qo‘mitasi', ru: 'Soliq.uz — Налоговый комитет' },
  { href: 'https://cbu.uz', title: 'CBU.uz — Орайлық банк', latn: 'CBU.uz — Oraylıq bank', uz: 'CBU.uz — Markaziy bank', ru: 'CBU.uz — Центральный банк' },
]

const PORTALS_TITLE = {
  'kaa-cyrl': 'Пайдалы рәсмий дәреклер',
  'kaa-latn': 'Paydalı rásmiy derekler',
  'uz-latn': 'Foydali rasmiy manbalar',
  'uz-cyrl': 'Фойдали расмий манбалар',
  ru: 'Полезные официальные ресурсы',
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

  const getPortalLabel = (p) => {
    if (locale === 'ru') return p.ru
    if (locale === 'uz-latn') return p.uz
    if (locale === 'kaa-latn') return p.latn
    return p.title
  }

  return (
    <div className="space-y-6">
      {/* Stitch Top Hub Header: Title + Subtitle + Right-Aligned Searchbar */}
      <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="flex max-w-2xl flex-col gap-1.5">
          <h2 className="text-[24px] font-bold tracking-[-0.3px] text-[#0F2544] leading-tight sm:text-[28px]">
            {hub.newsHub.title}
          </h2>
          <p className="text-[14px] leading-[21px] text-[#44474E]">
            {hub.newsHub.subtitle}
          </p>
        </div>

        {/* Stitch Searchbar Component */}
        <div className="relative flex w-full shrink-0 items-center rounded-xl border border-[#C4C6CF] bg-white transition-colors duration-150 focus-within:border-[#0F2544] focus-within:ring-1 focus-within:ring-[#0F2544] lg:w-96">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={hub.newsHub.searchPlaceholder}
            aria-label={hub.newsHub.searchPlaceholder}
            className="w-full border-0 bg-transparent py-2.5 pl-4 pr-11 text-[14px] text-[#191C1E] placeholder:text-[#44474E] outline-none"
          />
          <Search className="pointer-events-none absolute right-3.5 h-4.5 w-4.5 text-[#44474E]" />
        </div>
      </section>

      {/* Stitch Category Filter Pills Row */}
      <section className="flex flex-wrap items-center gap-2">
        {filters.map((f) => {
          const active = activeCat === f.id
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveCat(f.id)}
              className={`inline-flex items-center justify-center rounded-full px-4 py-2 text-[13px] font-semibold transition-colors duration-150 cursor-pointer sm:px-5 sm:py-2.5 sm:text-[14px] ${
                active
                  ? 'bg-[#0F2544] text-white'
                  : 'border border-[#C4C6CF] bg-white text-[#44474E] hover:bg-[#F2F4F6] hover:text-[#191C1E]'
              }`}
            >
              {f.label}
            </button>
          )
        })}
      </section>

      {/* Stitch 2-Column Layout: 8 cols Feed + 4 cols Sticky Sidebar */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Feed (8 cols) */}
        <div className="flex flex-col gap-4 lg:col-span-8">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-[#C4C6CF] bg-white p-10 text-center text-sm text-[#44474E]">
              {hub.newsHub.emptySearch}
            </div>
          ) : (
            filtered.map((item) => {
              const isOpen = expandedId === item.id
              const isIncentive = item.category === 'incentive'

              return (
                <article
                  key={item.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[#C4C6CF] bg-white p-5 sm:p-6"
                >
                  <header className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                          isIncentive
                            ? 'bg-[#BEFFDC] text-[#003825]'
                            : 'bg-[#E6E8EA] text-[#0F2544]'
                        }`}
                      >
                        {hub.newsHub.catLabels[item.category]}
                      </span>
                      <span className="rounded-lg bg-[#F2F4F6] px-2.5 py-1 font-mono text-[13px] font-medium text-[#0F2544] tabular-nums">
                        {item.docNumber}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#44474E]">
                      <Calendar className="h-3.5 w-3.5" />
                      <span className="font-mono text-[12px] tabular-nums">{item.date}</span>
                    </div>
                  </header>

                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-[17px] font-bold leading-[24px] text-[#191C1E] sm:text-[18px]">
                      {item.title}
                    </h3>
                    <p className="text-[14px] leading-[21px] text-[#44474E]">
                      {item.summary}
                    </p>
                  </div>

                  {/* Stitch Tonal Checklist Panel */}
                  {isOpen && (
                    <div className="flex flex-col gap-2.5 rounded-xl bg-[#F2F4F6] p-4">
                      {item.details.map((bullet, idx) => (
                        <div key={idx} className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#006C4A]" />
                          <span className="text-[14px] leading-[21px] text-[#191C1E]">{bullet}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEEF0] pt-3">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedId(isOpen ? null : item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2F4F6] px-3 py-1.5 text-[12px] font-semibold text-[#0F2544] transition-colors duration-150 hover:bg-[#ECEEF0] cursor-pointer"
                    >
                      {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      <span>{isOpen ? hub.newsHub.hideDetails : hub.newsHub.moreDetails}</span>
                    </button>

                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#006C4A] transition-colors duration-150 hover:text-[#005049]"
                    >
                      <span>{hub.newsHub.sourceLink}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </footer>
                </article>
              )
            })
          )}
        </div>

        {/* Stitch Right Sticky Sidebar (4 cols) */}
        <aside className="flex flex-col gap-4 lg:col-span-4 lg:sticky lg:top-36">
          {/* Deep Navy-to-Teal Gradient Sticky Advertising Card */}
          <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-br from-[#0F2544] to-[#005049] p-6 text-white shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-[#002B27] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#89F5E7]">
                {hub.adBadge}
              </span>
              <Megaphone className="h-5 w-5 text-[#89F5E7]" />
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-[18px] font-semibold leading-[24px] text-white">
                {hub.newsHub.adSideTitle}
              </h3>
              <p className="text-[14px] leading-[21px] text-[#D6E3FF]">
                {hub.newsHub.adSideText}
              </p>
            </div>

            <a
              href={CONTACT_PHONE_HREF}
              className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#006C4A] px-5 py-3.5 text-[14px] font-semibold text-white shadow-md transition-colors duration-150 hover:bg-[#003825] tabular-nums"
            >
              <Phone className="h-4 w-4" />
              <span className="font-mono text-[13px]">{hub.newsHub.adSideBtn}</span>
            </a>
          </div>

          {/* Stitch Useful Official Portals Card */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#C4C6CF] bg-white p-4">
            <h3 className="text-[15px] font-semibold text-[#0F2544]">
              {PORTALS_TITLE[locale] || PORTALS_TITLE['kaa-cyrl']}
            </h3>
            <div className="flex flex-col gap-2">
              {OFFICIAL_PORTALS.map((portal) => (
                <a
                  key={portal.href}
                  href={portal.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg bg-[#F2F4F6] p-2.5 text-[13px] font-medium text-[#191C1E] transition-colors duration-150 hover:bg-[#ECEEF0]"
                >
                  <span>{getPortalLabel(portal)}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#44474E]" />
                </a>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
