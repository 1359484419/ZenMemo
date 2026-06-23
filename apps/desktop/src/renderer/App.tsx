import React, { useEffect } from 'react'
import { useAppStore } from './stores/app-store'
import { setLocale, type Locale } from './i18n'
import TitleBar from './components/TitleBar'
import Sidebar from './components/Sidebar'
import Editor from './components/Editor'
import SearchModal from './components/SearchModal'
import Settings from './components/Settings'

export default function App() {
  const {
    loadFileTree,
    checkSyncStatus,
    settingsOpen,
    setTheme,
  } = useAppStore()

  useEffect(() => {
    const init = async () => {
      try {
        const config = await window.api.config.get()

        // Load language
        const savedLang = config.language as string
        if (savedLang === 'en' || savedLang === 'zh') {
          setLocale(savedLang as Locale)
        }

        // Load theme
        const savedTheme = await window.api.theme.get()
        const theme = (savedTheme as 'light' | 'dark' | 'system') || 'light'
        await setTheme(theme)
      } catch {
        await setTheme('light')
      }

      await loadFileTree()
      await checkSyncStatus()
    }

    init()

    const interval = setInterval(checkSyncStatus, 30000)
    return () => clearInterval(interval)
  }, [])

  // Git conflict notification
  useEffect(() => {
    const handler = (message: string) => {
      alert(`Git conflict: ${message}`)
    }
    window.api.git.onConflict(handler)
  }, [])

  // Save active file before window closes
  useEffect(() => {
    const handleBeforeUnload = () => {
      const { activeFile, saveActiveFile } = useAppStore.getState()
      if (activeFile?.dirty) {
        saveActiveFile()
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [])

  return (
    <div className="flex h-screen flex-col bg-bg text-text dark:bg-bg-dark dark:text-text-dark">
      <TitleBar />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar />

        <main className="flex-1 overflow-hidden">
          {settingsOpen ? <Settings /> : <Editor />}
        </main>
      </div>

      <SearchModal />
    </div>
  )
}
