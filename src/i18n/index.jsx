import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { DEFAULT_LOCALE, LOCALES, getT, resolveLocale } from './translations'

const LOCALE_STORAGE_KEY = 'finans_locale_v1'

function loadInitialLocale() {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (saved && LOCALES[saved]) return saved
  } catch {
    // ignore
  }
  return DEFAULT_LOCALE
}

const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [locale, setLocaleState] = useState(loadInitialLocale)

  const meta = LOCALES[locale] || LOCALES[DEFAULT_LOCALE]
  const t = useMemo(() => getT(locale), [locale])

  useEffect(() => {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale)
    } catch {
      // ignore
    }
    document.documentElement.lang = meta.htmlLang
    document.title = t.appTitle
  }, [locale, meta.htmlLang, t.appTitle])

  const setLocale = (nextLocale) => {
    if (LOCALES[nextLocale]) setLocaleState(nextLocale)
  }

  const setLanguage = (lang) => {
    // Preserve current script when switching between Karakalpak and Uzbek; RU uses Cyrillic
    const next = resolveLocale(lang, meta.script)
    setLocaleState(next)
  }

  const setScript = (script) => {
    if (meta.lang === 'ru') return
    const next = resolveLocale(meta.lang, script)
    setLocaleState(next)
  }

  const value = useMemo(
    () => ({
      locale,
      meta,
      t,
      setLocale,
      setLanguage,
      setScript,
    }),
    [locale, meta, t],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}

export function getSavedLocale() {
  return loadInitialLocale()
}
