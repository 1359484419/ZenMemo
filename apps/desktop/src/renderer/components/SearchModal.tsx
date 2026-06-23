import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useAppStore } from '../stores/app-store'
import { useLocale } from '../i18n'

export default function SearchModal() {
  const { searchOpen, searchResults, search, toggleSearch, openFile } = useAppStore()
  const { t } = useLocale()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'p') {
        e.preventDefault()
        toggleSearch()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [toggleSearch])

  useEffect(() => {
    if (searchOpen) {
      setQuery('')
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [searchOpen])

  const debouncedSearch = useCallback(
    (q: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        search(q)
      }, 300)
    },
    [search],
  )

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setQuery(val)
    debouncedSearch(val)
  }

  const handleSelect = (filePath: string) => {
    openFile(filePath)
    toggleSearch()
  }

  if (!searchOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 pt-24 backdrop-blur-sm"
      onClick={e => {
        if (e.target === e.currentTarget) toggleSearch()
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-border bg-bg shadow-2xl dark:border-border-dark dark:bg-bg-dark">
        <div className="flex items-center gap-3 border-b border-border/50 px-4 py-3 dark:border-border-dark/50">
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="flex-shrink-0 text-text/30 dark:text-text-dark/30">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5L14 14" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={handleChange}
            onKeyDown={e => {
              if (e.key === 'Escape') toggleSearch()
            }}
            placeholder={t('search.placeholder')}
            className="flex-1 bg-transparent text-sm text-text outline-none placeholder:text-text/30 dark:text-text-dark dark:placeholder:text-text-dark/30"
          />
          <kbd className="rounded bg-black/5 px-1.5 py-0.5 text-xs text-text/30 dark:bg-white/5 dark:text-text-dark/30">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto">
          {searchResults.length === 0 && query.trim() && (
            <div className="px-4 py-8 text-center text-sm text-text/30 dark:text-text-dark/30">
              {t('search.noResults')}
            </div>
          )}
          {searchResults.map((result, i) => (
            <button
              key={result.filePath + i}
              onClick={() => handleSelect(result.filePath)}
              className="flex w-full flex-col gap-0.5 px-4 py-2.5 text-left transition-colors hover:bg-accent/5"
            >
              <span className="text-sm font-medium text-text dark:text-text-dark">
                {result.title}
              </span>
              {result.snippet && (
                <span className="line-clamp-1 text-xs text-text/40 dark:text-text-dark/40">
                  {result.snippet}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
