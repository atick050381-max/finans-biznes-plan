import { useEffect, useRef, useState } from 'react'
import { Globe, ChevronDown, Check } from 'lucide-react'
import { useI18n } from '../i18n'

const LANG_OPTIONS = [
  { id: 'kaa', code: 'QQ', nativeCyrl: 'Қарақалпақша', nativeLatn: 'Qaraqalpaqsha' },
  { id: 'uz', code: 'UZ', nativeCyrl: 'Ўзбекча', nativeLatn: 'O‘zbekcha' },
  { id: 'ru', code: 'RU', nativeCyrl: 'Русский', nativeLatn: 'Русский' },
]

export default function LanguageSwitcher() {
  const { meta, t, setLanguage, setScript } = useI18n()
  const [open, setOpen] = useState(false)
  const [alignLeft, setAlignLeft] = useState(false)
  const boxRef = useRef(null)

  const toggleOpen = () => {
    setOpen((prev) => {
      const next = !prev
      if (next && boxRef.current) {
        const rect = boxRef.current.getBoundingClientRect()
        // Menu is 256px (w-64); if aligning right-0 would clip past left viewport edge, align left-0
        setAlignLeft(rect.right < 272)
      }
      return next
    })
  }

  useEffect(() => {
    if (!open) return
    const handleClickOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false)
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const handleResize = () => {
      if (boxRef.current) {
        const rect = boxRef.current.getBoundingClientRect()
        setAlignLeft(rect.right < 272)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKey)
    window.addEventListener('resize', handleResize)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKey)
      window.removeEventListener('resize', handleResize)
    }
  }, [open])

  const isRussian = meta.lang === 'ru'

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={toggleOpen}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/8 px-2.5 py-2 text-xs font-bold text-white transition hover:bg-white/15 cursor-pointer"
        aria-expanded={open}
        aria-haspopup="menu"
        title={t.langMenuTitle}
      >
        <Globe className="h-3.5 w-3.5 text-[#34D399]" />
        <span>{meta.shortBadge}</span>
        <ChevronDown className={`h-3 w-3 text-[#94A3B8] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          className={`absolute ${
            alignLeft ? 'left-0' : 'right-0'
          } mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#DCE3EE] bg-white p-3.5 text-[#0F2342] shadow-xl z-50`}
          role="menu"
        >
          {/* Languages */}
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
            {t.langSection}
          </div>
          <div className="space-y-1">
            {LANG_OPTIONS.map((opt) => {
              const selected = meta.lang === opt.id
              const display =
                opt.id === 'ru'
                  ? opt.nativeCyrl
                  : meta.script === 'latn'
                    ? opt.nativeLatn
                    : opt.nativeCyrl
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLanguage(opt.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                    selected
                      ? 'bg-[#ECFDF5] text-[#065F46]'
                      : 'text-[#334155] hover:bg-[#F1F5F9]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-7 items-center justify-center rounded-md bg-[#0F2342]/8 text-[10px] font-extrabold text-[#0F2342]">
                      {opt.code}
                    </span>
                    <span>{display}</span>
                  </span>
                  {selected && <Check className="h-3.5 w-3.5 text-[#059669]" />}
                </button>
              )
            })}
          </div>

          {/* Script Switcher (Cyrillic / Latin) */}
          <div className="mt-3.5 border-t border-[#E2E8F0] pt-3">
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
              {t.scriptSection}
            </div>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F1F5F9] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setScript('cyrl')}
                className={`rounded-lg py-1.5 transition cursor-pointer ${
                  meta.script === 'cyrl'
                    ? 'bg-[#0F2342] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F2342]'
                }`}
              >
                {t.scriptCyrl}
              </button>
              <button
                type="button"
                disabled={isRussian}
                onClick={() => setScript('latn')}
                className={`rounded-lg py-1.5 transition ${
                  isRussian
                    ? 'cursor-not-allowed text-[#94A3B8] opacity-60'
                    : meta.script === 'latn'
                      ? 'bg-[#0D9468] text-white shadow-xs cursor-pointer'
                      : 'text-[#64748B] hover:text-[#0F2342] cursor-pointer'
                }`}
              >
                {t.scriptLatn}
              </button>
            </div>
            {isRussian && (
              <p className="mt-1.5 text-[10px] text-[#64748B]">{t.ruScriptNote}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
