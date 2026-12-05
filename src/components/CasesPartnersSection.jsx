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
    <div className="flex items-center gap-2.5 rounded-xl bg-[#F2F4F6] px-3.5 py-3 transition-colors duration-150 hover:bg-[#ECEEF0]">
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
        <path
          d="M8 22L14 10L19 18L24 12"
          stroke={partner.accent}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="12" r="2.2" fill="#FFFFFF" />
      </svg>
      <div className="min-w-0">
        <div className="truncate text-[12px] font-bold tracking-wide text-[#0F2544]">
          {partner.name}
        </div>
        <div className="truncate text-[11px] text-[#44474E]">{partner.sector}</div>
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
      {/* Tax News & Presidential Decrees Preview Strip */}
      <section className="rounded-2xl border border-[#C4C6CF] bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-[18px] font-bold text-[#0F2544]">{hub.newsHub.previewTitle}</h3>
            <p className="text-[13px] text-[#44474E]">{hub.newsHub.previewSub}</p>
          </div>
          <button
            type="button"
            onClick={onOpenNews}
            className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#0F2544] px-4 py-2 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[#006C4A] cursor-pointer"
          >
            <span>{hub.newsHub.viewAllBtn}</span>
            <ArrowUpRight className="h-4 w-4 text-[#68DBA9]" />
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
                className="group flex flex-col justify-between rounded-xl border border-[#C4C6CF]/75 bg-[#F7F9FB] p-4 text-left transition-colors duration-150 hover:border-[#0F2544]/50 hover:bg-white cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2F4F6] px-2.5 py-1 font-mono text-[11px] font-medium text-[#0F2544]">
                      <Icon className="h-3 w-3 text-[#006C4A]" />
                      <span>{item.docNumber}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#44474E] tabular-nums">
                      {item.date}
                    </span>
                  </div>
                  <h4 className="mt-3 text-[14px] font-bold text-[#191C1E] leading-snug group-hover:text-[#006C4A]">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 line-clamp-3 text-[12px] leading-[18px] text-[#44474E]">
                    {item.summary}
                  </p>
                </div>
                <div className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-[#006C4A]">
                  <span>{hub.newsHub.moreDetails}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Testimonials & Real Case Studies + Partner Logos */}
      <section className="rounded-2xl border border-[#C4C6CF] bg-white p-5 sm:p-6">
        <div className="mb-4">
          <span className="inline-flex items-center rounded-full bg-[#BEFFDC] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#003825]">
            {hub.casesSection.badge}
          </span>
          <h3 className="mt-2 text-[18px] font-bold text-[#0F2544]">{hub.casesSection.title}</h3>
          <p className="text-[13px] text-[#44474E]">{hub.casesSection.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {hub.testimonials.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-[#C4C6CF]/75 bg-[#F7F9FB] p-4 transition-colors duration-150 hover:bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-[#006C4A]">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <Star key={n} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <Quote className="h-4 w-4 text-[#C4C6CF]" />
                </div>

                <div className="mt-2.5 inline-flex rounded-full bg-[#BEFFDC] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#003825]">
                  {item.metric}
                </div>

                <p className="mt-2.5 text-[13px] leading-[20px] text-[#191C1E]">
                  «{item.quote}»
                </p>
              </div>

              <div className="mt-4 border-t border-[#ECEEF0] pt-3">
                <div className="text-[13px] font-bold text-[#0F2544]">{item.name}</div>
                <div className="text-[12px] text-[#44474E]">{item.role}</div>
              </div>
            </article>
          ))}
        </div>

        {/* Partner Company Logos */}
        <div className="mt-6 border-t border-[#ECEEF0] pt-5">
          <div className="mb-3 flex items-center gap-2">
            <Handshake className="h-4 w-4 text-[#006C4A]" />
            <div>
              <h4 className="text-[13px] font-bold uppercase tracking-wide text-[#0F2544]">
                {hub.casesSection.partnersTitle}
              </h4>
              <p className="text-[12px] text-[#44474E]">{hub.casesSection.partnersSub}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {PARTNER_COMPANIES.map((partner) => (
              <PartnerLogoMark key={partner.id} partner={partner} />
            ))}
          </div>
        </div>
      </section>

      {/* Stitch Prominent Contact & Advertising Banner (+998 90 735 71 17) */}
      <section className="flex flex-col gap-4 rounded-2xl bg-gradient-to-br from-[#0F2544] to-[#005049] p-5 text-white shadow-md sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h3 className="text-[16px] font-bold text-white">{hub.casesSection.contactTitle}</h3>
          <p className="mt-1 text-[13px] text-[#D6E3FF]">{hub.casesSection.contactSub}</p>
        </div>
        <a
          href={CONTACT_PHONE_HREF}
          className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-[#006C4A] px-5 py-3 text-[14px] font-semibold text-white shadow-md transition-colors duration-150 hover:bg-[#003825] tabular-nums"
        >
          <Phone className="h-4 w-4" />
          <span className="font-mono">
            {hub.casesSection.callNow}: {CONTACT_PHONE_DISPLAY}
          </span>
        </a>
      </section>
    </div>
  )
}
