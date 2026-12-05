import { Star, Quote, Phone, Handshake, ArrowUpRight, Landmark, Award, Newspaper } from 'lucide-react'
import { useI18n } from '../i18n'
import {
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_HREF,
  PARTNER_COMPANIES,
  getHubData,
} from '../data/businessHubData'

function PartnerLogoMark({ partner }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-3 transition hover:border-[#CBD5E1] hover:bg-white">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill={partner.color} />
        <path d="M8 22L14 10L19 18L24 12" stroke={partner.accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="24" cy="12" r="2.2" fill="#FFFFFF" />
      </svg>
      <div className="min-w-0">
        <div className="truncate text-xs font-extrabold tracking-wide text-[#0F2342]">
          {partner.name}
        </div>
        <div className="truncate text-[10px] font-medium text-[#64748B]">{partner.sector}</div>
      </div>
    </div>
  )
}

export default function CasesPartnersSection({ onOpenNews }) {
  const { locale } = useI18n()
  const hub = getHubData(locale)
  const previewNews = hub.newsItems.slice(0, 3)

  const iconByCat = {
    decree: Landmark,
    incentive: Award,
    tax: Newspaper,
  }

  return (
    <div className="space-y-6">
      {/* Tax News, Incentives & Presidential Decrees Preview Strip */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0F2342]">{hub.newsHub.previewTitle}</h3>
            <p className="text-xs text-[#64748B]">{hub.newsHub.previewSub}</p>
          </div>
          <button
            type="button"
            onClick={onOpenNews}
            className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-[#0F2342] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#17345E] cursor-pointer"
          >
            <span>{hub.newsHub.viewAllBtn}</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#34D399]" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {previewNews.map((item) => {
            const Icon = iconByCat[item.category] || Newspaper
            return (
              <button
                key={item.id}
                type="button"
                onClick={onOpenNews}
                className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 text-left transition hover:border-[#0D9468]/50 hover:bg-white hover:shadow-xs cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-extrabold text-[#065F46]">
                      <Icon className="h-3 w-3" />
                      <span>{item.docNumber}</span>
                    </span>
                    <span className="text-[10px] font-semibold text-[#64748B] tabular-nums">
                      {item.date}
                    </span>
                  </div>
                  <h4 className="mt-2.5 text-xs font-bold text-[#0F2342] leading-snug group-hover:text-[#0D9468] sm:text-[13px]">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-[#64748B]">
                    {item.summary}
                  </p>
                </div>
                <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-[#17345E] group-hover:text-[#0D9468]">
                  <span>{hub.newsHub.moreDetails}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Testimonials & Real Case Studies */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
        <div className="mb-4">
          <span className="inline-flex items-center rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#065F46]">
            {hub.casesSection.badge}
          </span>
          <h3 className="mt-1.5 text-base font-bold text-[#0F2342]">{hub.casesSection.title}</h3>
          <p className="text-xs text-[#64748B]">{hub.casesSection.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {hub.testimonials.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 transition hover:border-[#CBD5E1] hover:bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-[#D97706]">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <Star key={n} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <Quote className="h-4 w-4 text-[#CBD5E1]" />
                </div>

                <div className="mt-2.5 inline-flex rounded-lg bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-extrabold text-[#059669]">
                  {item.metric}
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-[#334155]">
                  «{item.quote}»
                </p>
              </div>

              <div className="mt-4 border-t border-[#E2E8F0] pt-3">
                <div className="text-xs font-bold text-[#0F2342]">{item.name}</div>
                <div className="text-[11px] text-[#64748B]">{item.role}</div>
              </div>
            </article>
          ))}
        </div>

        {/* Partner Company Logos */}
        <div className="mt-6 border-t border-[#E2E8F0] pt-5">
          <div className="mb-3 flex items-center gap-2">
            <Handshake className="h-4 w-4 text-[#0D9468]" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#0F2342]">
                {hub.casesSection.partnersTitle}
              </h4>
              <p className="text-[11px] text-[#64748B]">{hub.casesSection.partnersSub}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {PARTNER_COMPANIES.map((partner) => (
              <PartnerLogoMark key={partner.id} partner={partner} />
            ))}
          </div>
        </div>
      </section>

      {/* Contact & Advertising Placement Bar (+998 90 735 71 17) */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#A7F3D0] bg-gradient-to-r from-[#ECFDF5] via-white to-[#EFF6FF] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-[#0F2342]">{hub.casesSection.contactTitle}</h3>
          <p className="mt-0.5 text-xs text-[#475569]">{hub.casesSection.contactSub}</p>
        </div>
        <a
          href={CONTACT_PHONE_HREF}
          className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-[#0F2342] px-5 py-3 text-sm font-extrabold text-white shadow-xs transition hover:bg-[#0D9468] tabular-nums"
        >
          <Phone className="h-4 w-4 text-[#34D399]" />
          <span>
            {hub.casesSection.callNow}: {CONTACT_PHONE_DISPLAY}
          </span>
        </a>
      </section>
    </div>
  )
}
