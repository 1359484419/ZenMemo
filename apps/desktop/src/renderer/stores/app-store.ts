import { create } from 'zustand'
import { marked } from 'marked'
import TurndownService from 'turndown'

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
})

function markdownToHtml(md: string): string {
  if (!md || !md.trim()) return ''
  return marked.parse(md, { async: false }) as string
}

function htmlToMarkdown(html: string): string {
  if (!html || !html.trim()) return ''
  return turndown.turndown(html)
}

interface FileNode {
  name: string
  path: string
  type: 'file' | 'directory'
  children?: FileNode[]
}

interface SearchResult {
  filePath: string
  title: string
  snippet: string
  score: number
}

interface ActiveFile {
  path: string
  content: string
  metadata: Record<string, unknown>
  body: string
  bodyHtml: string
  dirty: boolean
}

interface AppState {
  fileTree: FileNode[]
  activeFile: ActiveFile | null
  sidebarOpen: boolean
  theme: 'light' | 'dark' | 'system'
  syncStatus: 'idle' | 'syncing' | 'error' | 'unconfigured'
  syncChanges: number
  lastSyncTime: string | null
  searchOpen: boolean
  searchResults: SearchResult[]
  settingsOpen: boolean
  saving: boolean

  loadFileTree: () => Promise<void>
  openFile: (path: string) => Promise<void>
  saveActiveFile: () => Promise<void>
  createNote: (folder?: string) => Promise<void>
  deleteFile: (path: string) => Promise<void>
  toggleSidebar: () => void
  setTheme: (theme: 'light' | 'dark' | 'system') => Promise<void>
  sync: () => Promise<void>
  checkSyncStatus: () => Promise<void>
  search: (query: string) => Promise<void>
  toggleSearch: () => void
  toggleSettings: () => void
  updateBodyHtml: (html: string) => void
  updateTitle: (title: string) => void
}

export const useAppStore = create<AppState>((set, get) => ({
  fileTree: [],
  activeFile: null,
  sidebarOpen: true,
  theme: 'light',
  syncStatus: 'unconfigured',
  syncChanges: 0,
  lastSyncTime: null,
  searchOpen: false,
  searchResults: [],
  settingsOpen: false,
  saving: false,

  loadFileTree: async () => {
    try {
      const tree = await window.api.file.tree()
      set({ fileTree: tree })
    } catch (err) {
      console.error('Failed to load file tree:', err)
    }
  },

  openFile: async (path: string) => {
    // Save current file before switching
    const { activeFile } = get()
    if (activeFile?.dirty) {
      await get().saveActiveFile()
    }

    try {
      const content = await window.api.file.read(path)
      if (content === null) return
      const { metadata, body } = await window.api.note.parse(content)
      const bodyHtml = markdownToHtml(body)
      set({
        activeFile: { path, content, metadata, body, bodyHtml, dirty: false },
        settingsOpen: false,
      })
    } catch (err) {
      console.error('Failed to open file:', err)
    }
  },

  saveActiveFile: async () => {
    const { activeFile } = get()
    if (!activeFile) return
    set({ saving: true })
    try {
      const markdown = htmlToMarkdown(activeFile.bodyHtml)
      const serialized = await window.api.note.serialize(
        activeFile.metadata,
        markdown,
      )
      await window.api.file.write(activeFile.path, serialized)
      set(s => ({
        saving: false,
        activeFile: s.activeFile ? { ...s.activeFile, dirty: false } : null,
      }))
    } catch (err) {
      console.error('Failed to save file:', err)
      set({ saving: false })
    }
  },

  createNote: async (folder?: string) => {
    // Save current file before creating new
    const { activeFile } = get()
    if (activeFile?.dirty) {
      await get().saveActiveFile()
    }

    try {
      const now = new Date()
      const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19)
      const fileName = `untitled-${timestamp}.md`
      const dirPath = folder || 'inbox'
      const filePath = `${dirPath}/${fileName}`

      const metadata = {
        title: '',
        created: now.toISOString(),
        updated: now.toISOString(),
        tags: [],
      }
      const body = ''
      const content = await window.api.note.serialize(metadata, body)
      await window.api.file.write(filePath, content)
      await get().loadFileTree()
      await get().openFile(filePath)
    } catch (err) {
      console.error('Failed to create note:', err)
    }
  },

  deleteFile: async (path: string) => {
    try {
      await window.api.file.delete(path)
      const { activeFile } = get()
      if (activeFile?.path === path) {
        set({ activeFile: null })
      }
      await get().loadFileTree()
    } catch (err) {
      console.error('Failed to delete file:', err)
    }
  },

  toggleSidebar: () => {
    set(s => ({ sidebarOpen: !s.sidebarOpen }))
  },

  setTheme: async (theme: 'light' | 'dark' | 'system') => {
    set({ theme })
    await window.api.theme.set(theme)
    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.classList.toggle('dark', isDark)
  },

  sync: async () => {
    // Save before syncing
    const { activeFile } = get()
    if (activeFile?.dirty) {
      await get().saveActiveFile()
    }

    set({ syncStatus: 'syncing' })
    try {
      const result = await window.api.git.sync()
      if (result.success) {
        set({ syncStatus: 'idle', syncChanges: 0, lastSyncTime: result.timestamp })
        await get().loadFileTree()
      } else {
        set({ syncStatus: 'error' })
      }
    } catch (err) {
      console.error('Sync failed:', err)
      set({ syncStatus: 'error' })
    }
  },

  checkSyncStatus: async () => {
    try {
      const config = await window.api.config.get()
      const hasGitConfig = !!(config.gitRemoteUrl)
      const status = await window.api.git.status()
      if (!status.initialized && !hasGitConfig) {
        set({ syncStatus: 'unconfigured', syncChanges: 0 })
      } else {
        set(s => ({
          syncStatus: s.syncStatus === 'syncing' ? 'syncing' : 'idle',
          syncChanges: status.changes,
        }))
      }
    } catch {
      set({ syncStatus: 'unconfigured' })
    }
  },

  search: async (query: string) => {
    if (!query.trim()) {
      set({ searchResults: [] })
      return
    }
    try {
      const results = await window.api.search.query(query)
      set({ searchResults: results })
    } catch (err) {
      console.error('Search failed:', err)
      set({ searchResults: [] })
    }
  },

  toggleSearch: () => {
    set(s => ({ searchOpen: !s.searchOpen, searchResults: [] }))
  },

  toggleSettings: () => {
    set(s => ({ settingsOpen: !s.settingsOpen }))
  },

  updateBodyHtml: (bodyHtml: string) => {
    const { activeFile } = get()
    if (!activeFile) return
    set({
      activeFile: {
        ...activeFile,
        bodyHtml,
        dirty: true,
        metadata: { ...activeFile.metadata, updated: new Date().toISOString() },
      },
    })
  },

  updateTitle: (title: string) => {
    const { activeFile } = get()
    if (!activeFile) return
    set({
      activeFile: {
        ...activeFile,
        dirty: true,
        metadata: { ...activeFile.metadata, title, updated: new Date().toISOString() },
      },
    })
  },
}))
