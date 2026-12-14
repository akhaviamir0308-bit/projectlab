import { useEffect, useState } from 'react'
import type { Language, Theme } from '../../core/types'

function lsGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function lsSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* ignore */
  }
}

export function usePreferences() {
  const [language, setLanguage] = useState<Language>(() =>
    lsGet('pl.lang') === 'en' ? 'en' : 'fa',
  )
  const [theme, setTheme] = useState<Theme>(() =>
    lsGet('pl.theme') === 'light' ? 'light' : 'dark',
  )

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr'
    document.documentElement.setAttribute('data-theme', theme)
    lsSet('pl.lang', language)
    lsSet('pl.theme', theme)
  }, [language, theme])

  const toggleLanguage = () => setLanguage(l => (l === 'fa' ? 'en' : 'fa'))
  const toggleTheme = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'))

  return { language, theme, setLanguage, setTheme, toggleLanguage, toggleTheme }
}
