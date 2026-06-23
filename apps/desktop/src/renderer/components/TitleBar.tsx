import React from 'react'
import { useAppStore } from '../stores/app-store'
import { useLocale } from '../i18n'

export default function TitleBar() {
  const {
    syncStatus,
    syncChanges,
    toggleSearch,
    toggleSettings,
    toggleSidebar,
    sync,
  } = useAppStore()
  const { t } = useLocale()

  return (
    <div
      className="titlebar-drag flex h-10 items-center justify-between border-b border-border bg-sidebar px-3 dark:border-border-dark dark:bg-sidebar-dark"
    >
      {/* Left: traffic light space + sidebar toggle */}
      <div className="flex items-center gap-2">
        <div className="w-16" />
        <button
          onClick={toggleSidebar}
          className="titlebar-no-drag rounded p-1 text-text/60 hover:bg-black/5 dark:text-text-dark/60 dark:hover:bg-white/5"
          title={t('titlebar.toggleSidebar')}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 4h12M2 8h12M2 12h12" />
          </svg>
        </button>
      </div>

      {/* Center */}
      <div className="text-xs font-medium text-text/40 dark:text-text-dark/40">
        ZenMemo
      </div>

      {/* Right */}
      <div className="titlebar-no-drag flex items-center gap-1">
        <button
          onClick={toggleSearch}
          className="rounded p-1.5 text-text/60 hover:bg-black/5 dark:text-text-dark/60 dark:hover:bg-white/5"
          title={t('titlebar.search')}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5L14 14" />
          </svg>
        </button>

        <SyncButton status={syncStatus} changes={syncChanges} onSync={sync} />

        <button
          onClick={toggleSettings}
          className="rounded p-1.5 text-text/60 hover:bg-black/5 dark:text-text-dark/60 dark:hover:bg-white/5"
          title={t('titlebar.settings')}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="8" cy="8" r="2" />
            <path d="M8 1v2M8 13v2M1 8h2M13 8h2M2.93 2.93l1.41 1.41M11.66 11.66l1.41 1.41M2.93 13.07l1.41-1.41M11.66 4.34l1.41-1.41" />
          </svg>
        </button>
      </div>
    </div>
  )
}

function SyncButton({
  status,
  changes,
  onSync,
}: {
  status: string
  changes: number
  onSync: () => void
}) {
  const { t } = useLocale()
  let icon: React.ReactNode
  let label: string
  let colorClass: string

  switch (status) {
    case 'idle':
      if (changes > 0) {
        colorClass = 'text-orange-500'
        label = t('sync.changes', { count: changes })
        icon = (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <circle cx="8" cy="8" r="4" />
          </svg>
        )
      } else {
        colorClass = 'text-green-500'
        label = t('sync.synced')
        icon = (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 8.5l2.5 2.5L12 5" />
          </svg>
        )
      }
      break
    case 'syncing':
      colorClass = 'text-accent'
      label = t('sync.syncing')
      icon = (
        <svg className="animate-spin" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M8 2a6 6 0 1 1-4.24 1.76" />
          <path d="M8 2V5L5.5 3" fill="currentColor" stroke="none" />
        </svg>
      )
      break
    case 'error':
      colorClass = 'text-red-500'
      label = t('sync.failed')
      icon = (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="8" cy="8" r="6" />
          <path d="M8 5v4M8 11v0.5" />
        </svg>
      )
      break
    default:
      colorClass = 'text-text/30 dark:text-text-dark/30'
      label = t('sync.unconfigured')
      icon = (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.4">
          <path d="M8 2a6 6 0 1 1-4.24 1.76" />
          <path d="M8 2V5L5.5 3" fill="currentColor" stroke="none" />
        </svg>
      )
  }

  return (
    <button
      onClick={onSync}
      disabled={status === 'syncing' || status === 'unconfigured'}
      className={`flex items-center gap-1 rounded px-2 py-1 text-xs font-medium hover:bg-black/5 disabled:cursor-default disabled:opacity-60 dark:hover:bg-white/5 ${colorClass}`}
      title={label}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}
