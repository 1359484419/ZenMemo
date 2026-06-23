import React, { useState, useEffect } from 'react'
import { useAppStore } from '../stores/app-store'
import { useLocale, type Locale } from '../i18n'

export default function Settings() {
  const { theme, setTheme } = useAppStore()
  const { t } = useLocale()

  return (
    <div className="h-full overflow-y-auto px-12 py-8">
      <h1 className="mb-8 text-2xl font-bold text-text dark:text-text-dark">{t('settings.title')}</h1>

      <div className="space-y-8">
        <GitSyncSection />
        <EditorPrefsSection theme={theme} setTheme={setTheme} />
        <ImportSection />
        <AboutSection />
      </div>
    </div>
  )
}

function GitSyncSection() {
  const { t } = useLocale()
  const [repoUrl, setRepoUrl] = useState('')
  const [token, setToken] = useState('')
  const [authorName, setAuthorName] = useState('')
  const [authorEmail, setAuthorEmail] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; error?: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const checkSyncStatus = useAppStore(s => s.checkSyncStatus)

  useEffect(() => {
    window.api.config.get().then(config => {
      setRepoUrl((config.gitRemoteUrl as string) || '')
      setToken((config.gitToken as string) || '')
      setAuthorName((config.gitAuthorName as string) || '')
      setAuthorEmail((config.gitAuthorEmail as string) || '')
    })
  }, [])

  const handleTestConnection = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const result = await window.api.git.testConnection(repoUrl, token)
      setTestResult(result)
    } catch {
      setTestResult({ success: false, error: t('settings.connectionFailed') })
    }
    setTesting(false)
  }

  const handleSave = async () => {
    setSaving(true)
    await window.api.config.setAll({
      gitRemoteUrl: repoUrl,
      gitToken: token,
      gitAuthorName: authorName,
      gitAuthorEmail: authorEmail,
    })
    await checkSyncStatus()
    setSaving(false)
  }

  return (
    <section>
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-text dark:text-text-dark">
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M8 2a6 6 0 1 1-4.24 1.76" />
          <path d="M8 2V5L5.5 3" fill="currentColor" stroke="none" />
        </svg>
        {t('settings.gitSync')}
      </h2>
      <div className="space-y-3 rounded-lg border border-border/50 bg-sidebar/50 p-4 dark:border-border-dark/50 dark:bg-sidebar-dark/50">
        <Field label={t('settings.repoUrl')} value={repoUrl} onChange={setRepoUrl} placeholder="https://github.com/user/repo.git" />
        <Field label={t('settings.token')} value={token} onChange={setToken} placeholder="ghp_xxxx" type="password" />
        <Field label={t('settings.authorName')} value={authorName} onChange={setAuthorName} placeholder="Your Name" />
        <Field label={t('settings.authorEmail')} value={authorEmail} onChange={setAuthorEmail} placeholder="you@example.com" />

        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={handleTestConnection}
            disabled={testing || !repoUrl || !token}
            className="rounded-md border border-border bg-bg px-3 py-1.5 text-sm font-medium text-text transition-colors hover:bg-black/5 disabled:opacity-50 dark:border-border-dark dark:bg-bg-dark dark:text-text-dark dark:hover:bg-white/5"
          >
            {testing ? t('settings.testing') : t('settings.testConnection')}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {saving ? t('settings.saving') : t('settings.saveConfig')}
          </button>
          {testResult && (
            <span className={`text-sm ${testResult.success ? 'text-green-500' : 'text-red-500'}`}>
              {testResult.success ? t('settings.connectionSuccess') : testResult.error || t('settings.connectionFailed')}
            </span>
          )}
        </div>
      </div>
    </section>
  )
}

function EditorPrefsSection({
  theme,
  setTheme,
}: {
  theme: string
  setTheme: (t: 'light' | 'dark' | 'system') => void
}) {
  const { t, locale, setLocale } = useLocale()

  return (
    <section>
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-text dark:text-text-dark">
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="2" width="12" height="12" rx="2" />
          <path d="M5 6h6M5 8.5h4M5 11h2" />
        </svg>
        {t('settings.editorPrefs')}
      </h2>
      <div className="space-y-4 rounded-lg border border-border/50 bg-sidebar/50 p-4 dark:border-border-dark/50 dark:bg-sidebar-dark/50">
        {/* Theme */}
        <div>
          <label className="mb-1 block text-sm font-medium text-text/60 dark:text-text-dark/60">
            {t('settings.theme')}
          </label>
          <div className="flex gap-2">
            {(['light', 'dark', 'system'] as const).map(th => (
              <button
                key={th}
                onClick={() => setTheme(th)}
                className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                  theme === th
                    ? 'bg-accent text-white'
                    : 'border border-border bg-bg text-text hover:bg-black/5 dark:border-border-dark dark:bg-bg-dark dark:text-text-dark dark:hover:bg-white/5'
                }`}
              >
                {th === 'light' ? t('settings.themeLight') : th === 'dark' ? t('settings.themeDark') : t('settings.themeSystem')}
              </button>
            ))}
          </div>
        </div>

        {/* Language */}
        <div>
          <label className="mb-1 block text-sm font-medium text-text/60 dark:text-text-dark/60">
            {t('settings.language')}
          </label>
          <div className="flex gap-2">
            {([{ key: 'zh', label: '中文' }, { key: 'en', label: 'English' }] as const).map(lang => (
              <button
                key={lang.key}
                onClick={() => setLocale(lang.key as Locale)}
                className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                  locale === lang.key
                    ? 'bg-accent text-white'
                    : 'border border-border bg-bg text-text hover:bg-black/5 dark:border-border-dark dark:bg-bg-dark dark:text-text-dark dark:hover:bg-white/5'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function ImportSection() {
  const { t } = useLocale()
  const [importPath, setImportPath] = useState<string | null>(null)
  const [scanResult, setScanResult] = useState<{ totalFiles: number; totalSize: number } | null>(null)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<{ imported: number } | null>(null)
  const loadFileTree = useAppStore(s => s.loadFileTree)

  const handleSelectFolder = async () => {
    const path = await window.api.import.selectFolder()
    if (path) {
      setImportPath(path)
      setScanResult(null)
      setImportResult(null)
      const scan = await window.api.import.scan(path)
      setScanResult(scan)
    }
  }

  const handleImport = async () => {
    if (!importPath) return
    setImporting(true)
    const result = await window.api.import.execute(importPath, true)
    setImportResult(result)
    setImporting(false)
    await loadFileTree()
  }

  return (
    <section>
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-text dark:text-text-dark">
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M8 10V2M5 5l3-3 3 3M2 10v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3" />
        </svg>
        {t('settings.import')}
      </h2>
      <div className="space-y-3 rounded-lg border border-border/50 bg-sidebar/50 p-4 dark:border-border-dark/50 dark:bg-sidebar-dark/50">
        <button
          onClick={handleSelectFolder}
          className="rounded-md border border-border bg-bg px-3 py-1.5 text-sm font-medium text-text transition-colors hover:bg-black/5 dark:border-border-dark dark:bg-bg-dark dark:text-text-dark dark:hover:bg-white/5"
        >
          {t('settings.selectFolder')}
        </button>

        {importPath && (
          <p className="text-sm text-text/60 dark:text-text-dark/60">
            {t('settings.path', { path: importPath })}
          </p>
        )}

        {scanResult && (
          <div className="text-sm text-text/60 dark:text-text-dark/60">
            <p>{t('settings.foundFiles', { count: scanResult.totalFiles, size: (scanResult.totalSize / 1024).toFixed(1) })}</p>
            <button
              onClick={handleImport}
              disabled={importing}
              className="mt-2 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {importing ? t('settings.importing') : t('settings.startImport')}
            </button>
          </div>
        )}

        {importResult && (
          <p className="text-sm text-green-600 dark:text-green-400">
            {t('settings.importSuccess', { count: importResult.imported })}
          </p>
        )}
      </div>
    </section>
  )
}

function AboutSection() {
  const { t } = useLocale()

  return (
    <section>
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-text dark:text-text-dark">
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="8" cy="8" r="6" />
          <path d="M8 5v0.5M8 7v4" />
        </svg>
        {t('settings.about')}
      </h2>
      <div className="space-y-2 rounded-lg border border-border/50 bg-sidebar/50 p-4 dark:border-border-dark/50 dark:bg-sidebar-dark/50">
        <p className="text-sm text-text/70 dark:text-text-dark/70">
          <strong>{t('settings.aboutDesc')}</strong>
        </p>
        <p className="text-xs text-text/40 dark:text-text-dark/40">
          {t('settings.version')}
        </p>
        <p className="text-xs text-text/40 dark:text-text-dark/40">
          {t('settings.aboutDetail')}
        </p>
      </div>
    </section>
  )
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-text/60 dark:text-text-dark/60">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-border bg-bg px-3 py-1.5 text-sm text-text outline-none transition-colors focus:border-accent dark:border-border-dark dark:bg-bg-dark dark:text-text-dark dark:focus:border-accent"
      />
    </div>
  )
}
