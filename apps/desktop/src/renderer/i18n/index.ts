import { useState, useEffect, useCallback } from 'react'

export type Locale = 'zh' | 'en'

// 翻译 key 的类型
type TranslationKeys = {
  // App
  'app.name': string
  // Sidebar
  'sidebar.notes': string
  'sidebar.newNote': string
  'sidebar.newFolder': string
  'sidebar.inbox': string
  'sidebar.noNotes': string
  'sidebar.folderName': string
  'sidebar.deleteConfirm': string
  'sidebar.addNoteHere': string
  // Directory display names
  'dir.inbox': string
  'dir.notes': string
  'dir.notes/tech': string
  'dir.notes/reading': string
  'dir.notes/ideas': string
  'dir.notes/journal': string
  'dir.projects': string
  'dir.agent-memory': string
  'dir.agent-memory/user': string
  'dir.agent-memory/feedback': string
  'dir.agent-memory/insights': string
  'dir.agent-memory/reference': string
  'dir.attachments': string
  'dir.templates': string
  // Vault
  'vault.title': string
  'vault.currentPath': string
  'vault.changePath': string
  'vault.openInFinder': string
  'vault.pathChanged': string
  // Editor
  'editor.placeholder': string
  'editor.noteTitle': string
  'editor.chars': string
  'editor.saving': string
  'editor.saved': string
  'editor.unsaved': string
  'editor.attachment': string
  // Welcome
  'welcome.title': string
  'welcome.subtitle': string
  'welcome.newNote': string
  // TitleBar
  'titlebar.toggleSidebar': string
  'titlebar.search': string
  'titlebar.settings': string
  // Sync
  'sync.synced': string
  'sync.changes': string
  'sync.syncing': string
  'sync.failed': string
  'sync.unconfigured': string
  'sync.init': string
  'sync.initializing': string
  'sync.initSuccess': string
  'sync.push': string
  'sync.pushing': string
  'sync.pushSuccess': string
  'sync.pushFailed': string
  'sync.pull': string
  'sync.pulling': string
  'sync.pullSuccess': string
  'sync.pullFailed': string
  'sync.initDesc': string
  'sync.pushDesc': string
  'sync.pullDesc': string
  // Search
  'search.placeholder': string
  'search.noResults': string
  // Settings
  'settings.title': string
  'settings.gitSync': string
  'settings.repoUrl': string
  'settings.token': string
  'settings.authorName': string
  'settings.authorEmail': string
  'settings.testConnection': string
  'settings.testing': string
  'settings.saveConfig': string
  'settings.saving': string
  'settings.connectionSuccess': string
  'settings.connectionFailed': string
  'settings.editorPrefs': string
  'settings.theme': string
  'settings.themeLight': string
  'settings.themeDark': string
  'settings.themeSystem': string
  'settings.language': string
  'settings.import': string
  'settings.selectFolder': string
  'settings.path': string
  'settings.foundFiles': string
  'settings.startImport': string
  'settings.importing': string
  'settings.importSuccess': string
  'settings.about': string
  'settings.aboutDesc': string
  'settings.version': string
  'settings.aboutDetail': string
}

const zh: TranslationKeys = {
  'app.name': 'ZenMemo',
  'sidebar.notes': '笔记',
  'sidebar.newNote': '新建笔记',
  'sidebar.newFolder': '新建文件夹',
  'sidebar.inbox': '收集箱',
  'sidebar.noNotes': '暂无笔记',
  'sidebar.folderName': '文件夹名称',
  'sidebar.deleteConfirm': '确定删除「{name}」吗？',
  'sidebar.addNoteHere': '在此文件夹新建笔记',
  'dir.inbox': '收集箱',
  'dir.notes': '笔记',
  'dir.notes/tech': '技术',
  'dir.notes/reading': '阅读',
  'dir.notes/ideas': '灵感',
  'dir.notes/journal': '日记',
  'dir.projects': '项目',
  'dir.agent-memory': 'AI 记忆',
  'dir.agent-memory/user': '用户画像',
  'dir.agent-memory/feedback': '反馈',
  'dir.agent-memory/insights': '知识沉淀',
  'dir.agent-memory/reference': '参考引用',
  'dir.attachments': '附件',
  'dir.templates': '模板',
  'vault.title': '知识库',
  'vault.currentPath': '存放位置',
  'vault.changePath': '更改位置',
  'vault.openInFinder': '在 Finder 中打开',
  'vault.pathChanged': '位置已更改，重启后生效',
  'editor.placeholder': '开始写作...',
  'editor.noteTitle': '笔记标题',
  'editor.chars': '{count} 字',
  'editor.saving': '保存中...',
  'editor.saved': '已保存',
  'editor.unsaved': '未保存',
  'editor.attachment': '插入附件',
  'welcome.title': '欢迎使用 ZenMemo',
  'welcome.subtitle': '选择左侧笔记开始编辑，或创建一篇新笔记',
  'welcome.newNote': '新建笔记',
  'titlebar.toggleSidebar': '切换侧边栏',
  'titlebar.search': '搜索 (⌘P)',
  'titlebar.settings': '设置',
  'sync.synced': '已同步',
  'sync.changes': '{count} 个更改',
  'sync.syncing': '同步中...',
  'sync.failed': '同步失败',
  'sync.unconfigured': '未配置同步',
  'sync.init': '初始化',
  'sync.initializing': '初始化中...',
  'sync.initSuccess': '初始化完成',
  'sync.push': '推送到云端',
  'sync.pushing': '推送中...',
  'sync.pushSuccess': '推送成功',
  'sync.pushFailed': '推送失败',
  'sync.pull': '同步远程',
  'sync.pulling': '同步中...',
  'sync.pullSuccess': '同步成功',
  'sync.pullFailed': '同步失败',
  'sync.initDesc': '初始化 Git 仓库并关联远程地址',
  'sync.pushDesc': '将本地更改推送到远程仓库',
  'sync.pullDesc': '拉取远程更改并合并到本地',
  'search.placeholder': '搜索笔记...',
  'search.noResults': '未找到匹配结果',
  'settings.title': '设置',
  'settings.gitSync': 'Git 同步',
  'settings.repoUrl': '仓库地址',
  'settings.token': 'Token',
  'settings.authorName': '作者名',
  'settings.authorEmail': '邮箱',
  'settings.testConnection': '测试连接',
  'settings.testing': '测试中...',
  'settings.saveConfig': '保存配置',
  'settings.saving': '保存中...',
  'settings.connectionSuccess': '连接成功',
  'settings.connectionFailed': '连接失败',
  'settings.editorPrefs': '编辑器偏好',
  'settings.theme': '主题',
  'settings.themeLight': '浅色',
  'settings.themeDark': '深色',
  'settings.themeSystem': '跟随系统',
  'settings.language': '语言',
  'settings.import': '导入',
  'settings.selectFolder': '选择文件夹',
  'settings.path': '路径：{path}',
  'settings.foundFiles': '发现 {count} 个文件，共 {size} KB',
  'settings.startImport': '开始导入',
  'settings.importing': '导入中...',
  'settings.importSuccess': '成功导入 {count} 个文件',
  'settings.about': '关于',
  'settings.aboutDesc': 'ZenMemo — 宁静的个人知识库',
  'settings.version': '版本 0.1.0',
  'settings.aboutDetail': '基于 Markdown，本地优先，Git 同步',
}

const en: TranslationKeys = {
  'app.name': 'ZenMemo',
  'sidebar.notes': 'Notes',
  'sidebar.newNote': 'New Note',
  'sidebar.newFolder': 'New Folder',
  'sidebar.inbox': 'Inbox',
  'sidebar.noNotes': 'No notes yet',
  'sidebar.folderName': 'Folder name',
  'sidebar.deleteConfirm': 'Delete "{name}"?',
  'sidebar.addNoteHere': 'New note in this folder',
  'dir.inbox': 'Inbox',
  'dir.notes': 'Notes',
  'dir.notes/tech': 'Tech',
  'dir.notes/reading': 'Reading',
  'dir.notes/ideas': 'Ideas',
  'dir.notes/journal': 'Journal',
  'dir.projects': 'Projects',
  'dir.agent-memory': 'AI Memory',
  'dir.agent-memory/user': 'User',
  'dir.agent-memory/feedback': 'Feedback',
  'dir.agent-memory/insights': 'Insights',
  'dir.agent-memory/reference': 'Reference',
  'dir.attachments': 'Attachments',
  'dir.templates': 'Templates',
  'vault.title': 'Knowledge Base',
  'vault.currentPath': 'Location',
  'vault.changePath': 'Change Location',
  'vault.openInFinder': 'Open in Finder',
  'vault.pathChanged': 'Location changed, restart to take effect',
  'editor.placeholder': 'Start writing...',
  'editor.noteTitle': 'Note title',
  'editor.chars': '{count} chars',
  'editor.saving': 'Saving...',
  'editor.saved': 'Saved',
  'editor.unsaved': 'Unsaved',
  'editor.attachment': 'Insert attachment',
  'welcome.title': 'Welcome to ZenMemo',
  'welcome.subtitle': 'Select a note from the sidebar or create a new one',
  'welcome.newNote': 'New Note',
  'titlebar.toggleSidebar': 'Toggle sidebar',
  'titlebar.search': 'Search (⌘P)',
  'titlebar.settings': 'Settings',
  'sync.synced': 'Synced',
  'sync.changes': '{count} changes',
  'sync.syncing': 'Syncing...',
  'sync.failed': 'Sync failed',
  'sync.unconfigured': 'Sync not configured',
  'sync.init': 'Initialize',
  'sync.initializing': 'Initializing...',
  'sync.initSuccess': 'Initialized',
  'sync.push': 'Push to Remote',
  'sync.pushing': 'Pushing...',
  'sync.pushSuccess': 'Pushed',
  'sync.pushFailed': 'Push failed',
  'sync.pull': 'Sync Remote',
  'sync.pulling': 'Syncing...',
  'sync.pullSuccess': 'Synced',
  'sync.pullFailed': 'Sync failed',
  'sync.initDesc': 'Initialize Git repo and link remote',
  'sync.pushDesc': 'Push local changes to remote',
  'sync.pullDesc': 'Pull remote changes and merge locally',
  'search.placeholder': 'Search notes...',
  'search.noResults': 'No results found',
  'settings.title': 'Settings',
  'settings.gitSync': 'Git Sync',
  'settings.repoUrl': 'Repository URL',
  'settings.token': 'Token',
  'settings.authorName': 'Author name',
  'settings.authorEmail': 'Email',
  'settings.testConnection': 'Test Connection',
  'settings.testing': 'Testing...',
  'settings.saveConfig': 'Save Config',
  'settings.saving': 'Saving...',
  'settings.connectionSuccess': 'Connected',
  'settings.connectionFailed': 'Connection failed',
  'settings.editorPrefs': 'Editor Preferences',
  'settings.theme': 'Theme',
  'settings.themeLight': 'Light',
  'settings.themeDark': 'Dark',
  'settings.themeSystem': 'System',
  'settings.language': 'Language',
  'settings.import': 'Import',
  'settings.selectFolder': 'Select Folder',
  'settings.path': 'Path: {path}',
  'settings.foundFiles': 'Found {count} files, {size} KB total',
  'settings.startImport': 'Start Import',
  'settings.importing': 'Importing...',
  'settings.importSuccess': 'Successfully imported {count} files',
  'settings.about': 'About',
  'settings.aboutDesc': 'ZenMemo — A zen personal knowledge base',
  'settings.version': 'Version 0.1.0',
  'settings.aboutDetail': 'Markdown-based, local-first, Git synced',
}

const translations: Record<Locale, TranslationKeys> = { zh, en }

let currentLocale: Locale = 'zh'
let listeners: Set<() => void> = new Set()

export function setLocale(locale: Locale) {
  currentLocale = locale
  listeners.forEach(fn => fn())
}

export function getLocale(): Locale {
  return currentLocale
}

export function t(key: keyof TranslationKeys, params?: Record<string, string | number>): string {
  let text = translations[currentLocale][key] || translations['zh'][key] || key
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      text = text.replace(`{${k}}`, String(v))
    })
  }
  return text
}

export function dirName(path: string): string {
  const key = `dir.${path}` as keyof TranslationKeys
  if (translations[currentLocale][key]) {
    return translations[currentLocale][key]
  }
  return path.split('/').pop() || path
}

export function useLocale() {
  const [, forceUpdate] = useState(0)

  useEffect(() => {
    const listener = () => forceUpdate(n => n + 1)
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }, [])

  const changeLocale = useCallback((locale: Locale) => {
    setLocale(locale)
    window.api.config.set('language', locale)
  }, [])

  return { locale: currentLocale, setLocale: changeLocale, t }
}
