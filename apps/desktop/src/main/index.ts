import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, unlinkSync, renameSync, rmSync } from 'fs'
import { is } from '@electron-toolkit/utils'
import matter from 'gray-matter'
import { DEFAULT_DIRS, DEFAULT_GITIGNORE, DEFAULT_README } from '@zenmemo/core'
import git from 'isomorphic-git'
import http from 'isomorphic-git/http/node'
import fs from 'fs'

let mainWindow: BrowserWindow | null = null

const CONFIG_DIR = join(app.getPath('userData'), 'config')
const CONFIG_FILE = join(CONFIG_DIR, 'settings.json')

function getConfig(): Record<string, unknown> {
  try {
    if (existsSync(CONFIG_FILE)) {
      return JSON.parse(readFileSync(CONFIG_FILE, 'utf-8'))
    }
  } catch { /* ignore */ }
  return {}
}

function saveConfig(config: Record<string, unknown>) {
  if (!existsSync(CONFIG_DIR)) mkdirSync(CONFIG_DIR, { recursive: true })
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2))
}

function getVaultPath(): string {
  const config = getConfig()
  return (config.vaultPath as string) || join(app.getPath('documents'), 'ZenMemo')
}

function ensureVault(vaultPath: string) {
  if (!existsSync(vaultPath)) {
    mkdirSync(vaultPath, { recursive: true })
  }
  for (const dir of DEFAULT_DIRS) {
    const dirPath = join(vaultPath, dir)
    if (!existsSync(dirPath)) {
      mkdirSync(dirPath, { recursive: true })
    }
  }
  const gitignorePath = join(vaultPath, '.gitignore')
  if (!existsSync(gitignorePath)) {
    writeFileSync(gitignorePath, DEFAULT_GITIGNORE)
  }
  const readmePath = join(vaultPath, 'README.md')
  if (!existsSync(readmePath)) {
    writeFileSync(readmePath, DEFAULT_README)
  }
}

interface FileNode {
  name: string
  path: string
  type: 'file' | 'directory'
  children?: FileNode[]
}

function buildFileTree(dirPath: string, basePath: string): FileNode[] {
  const entries = readdirSync(dirPath, { withFileTypes: true })
  const result: FileNode[] = []
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const fullPath = join(dirPath, entry.name)
    const relativePath = fullPath.replace(basePath + '/', '')
    if (entry.isDirectory()) {
      result.push({
        name: entry.name,
        path: relativePath,
        type: 'directory',
        children: buildFileTree(fullPath, basePath)
      })
    } else if (entry.name.endsWith('.md')) {
      result.push({
        name: entry.name,
        path: relativePath,
        type: 'file'
      })
    }
  }
  result.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'directory' ? -1 : 1
    return a.name.localeCompare(b.name)
  })
  return result
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// ─── IPC Handlers ────────────────────────────────────────

// Vault
ipcMain.handle('vault:getPath', () => getVaultPath())

ipcMain.handle('vault:setPath', async (_event, newPath: string) => {
  const config = getConfig()
  config.vaultPath = newPath
  saveConfig(config)
  ensureVault(newPath)
  return newPath
})

ipcMain.handle('vault:selectPath', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory', 'createDirectory'],
    title: '选择知识库目录'
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

ipcMain.handle('vault:openInFinder', async () => {
  shell.openPath(getVaultPath())
  return true
})

ipcMain.handle('vault:init', async () => {
  const vaultPath = getVaultPath()
  ensureVault(vaultPath)
  return vaultPath
})

// File tree
ipcMain.handle('file:tree', () => {
  const vaultPath = getVaultPath()
  ensureVault(vaultPath)
  return buildFileTree(vaultPath, vaultPath)
})

// File CRUD
ipcMain.handle('file:read', (_event, relativePath: string) => {
  const fullPath = join(getVaultPath(), relativePath)
  if (!existsSync(fullPath)) return null
  return readFileSync(fullPath, 'utf-8')
})

ipcMain.handle('file:write', (_event, relativePath: string, content: string) => {
  const fullPath = join(getVaultPath(), relativePath)
  const dir = join(fullPath, '..')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  writeFileSync(fullPath, content, 'utf-8')
  return true
})

ipcMain.handle('file:delete', (_event, relativePath: string) => {
  const fullPath = join(getVaultPath(), relativePath)
  if (existsSync(fullPath)) {
    const stat = statSync(fullPath)
    if (stat.isDirectory()) {
      rmSync(fullPath, { recursive: true })
    } else {
      unlinkSync(fullPath)
    }
  }
  return true
})

ipcMain.handle('file:rename', (_event, oldPath: string, newPath: string) => {
  const fullOld = join(getVaultPath(), oldPath)
  const fullNew = join(getVaultPath(), newPath)
  const dir = join(fullNew, '..')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  renameSync(fullOld, fullNew)
  return true
})

ipcMain.handle('file:createDir', (_event, relativePath: string) => {
  const fullPath = join(getVaultPath(), relativePath)
  if (!existsSync(fullPath)) mkdirSync(fullPath, { recursive: true })
  return true
})

// Image / binary file save
ipcMain.handle('file:saveImage', (_event, base64Data: string, fileName: string) => {
  const vaultPath = getVaultPath()
  const attachDir = join(vaultPath, 'attachments')
  if (!existsSync(attachDir)) mkdirSync(attachDir, { recursive: true })

  const ext = fileName.split('.').pop() || 'png'
  const name = `img-${Date.now()}.${ext}`
  const fullPath = join(attachDir, name)

  const buffer = Buffer.from(base64Data, 'base64')
  writeFileSync(fullPath, buffer)

  return `attachments/${name}`
})

ipcMain.handle('file:readImageAsDataUrl', (_event, relativePath: string) => {
  const fullPath = join(getVaultPath(), relativePath)
  if (!existsSync(fullPath)) return null
  const buffer = readFileSync(fullPath)
  const ext = relativePath.split('.').pop()?.toLowerCase() || 'png'
  const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg'
    : ext === 'gif' ? 'image/gif'
    : ext === 'webp' ? 'image/webp'
    : ext === 'svg' ? 'image/svg+xml'
    : 'image/png'
  return `data:${mime};base64,${buffer.toString('base64')}`
})

// Attachment upload (any file type)
ipcMain.handle('file:uploadAttachment', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile', 'multiSelections'],
    title: 'Select attachments',
  })
  if (result.canceled || result.filePaths.length === 0) return []

  const vaultPath = getVaultPath()
  const attachDir = join(vaultPath, 'attachments')
  if (!existsSync(attachDir)) mkdirSync(attachDir, { recursive: true })

  const saved: Array<{ name: string; path: string; isImage: boolean }> = []
  for (const filePath of result.filePaths) {
    const originalName = filePath.split('/').pop() || 'file'
    const ext = originalName.includes('.') ? originalName.split('.').pop()! : ''
    const name = `${Date.now()}-${originalName}`
    const destPath = join(attachDir, name)
    const buffer = readFileSync(filePath)
    writeFileSync(destPath, buffer)
    const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp']
    saved.push({
      name: originalName,
      path: `attachments/${name}`,
      isImage: imageExts.includes(ext.toLowerCase()),
    })
  }
  return saved
})

// Note operations (with frontmatter)
ipcMain.handle('note:parse', (_event, content: string) => {
  const { data, content: body } = matter(content)
  return { metadata: data, body }
})

ipcMain.handle('note:serialize', (_event, metadata: Record<string, unknown>, body: string) => {
  return matter.stringify(body, metadata)
})

// Config
ipcMain.handle('config:get', () => getConfig())
ipcMain.handle('config:set', (_event, key: string, value: unknown) => {
  const config = getConfig()
  config[key] = value
  saveConfig(config)
  return true
})
ipcMain.handle('config:setAll', (_event, newConfig: Record<string, unknown>) => {
  const config = getConfig()
  Object.assign(config, newConfig)
  saveConfig(config)
  return true
})

// Git sync
ipcMain.handle('git:init', async () => {
  const dir = getVaultPath()
  const gitDir = join(dir, '.git')
  if (!existsSync(gitDir)) {
    await git.init({ fs, dir, defaultBranch: 'main' })
  }
  return true
})

ipcMain.handle('git:clone', async (_event, url: string, targetDir: string, token?: string) => {
  const onAuth = token ? () => ({ username: 'x-access-token', password: token }) : undefined
  await git.clone({ fs, http, dir: targetDir, url, singleBranch: true, depth: 1, onAuth })
  return true
})

ipcMain.handle('git:push', async () => {
  const dir = getVaultPath()
  const config = getConfig()
  const remoteUrl = config.gitRemoteUrl as string
  const token = config.gitToken as string
  const authorName = (config.gitAuthorName as string) || 'ZenMemo User'
  const authorEmail = (config.gitAuthorEmail as string) || 'user@zenmemo.local'

  if (!remoteUrl) throw new Error('Git remote URL not configured')
  const onAuth = token ? () => ({ username: 'x-access-token', password: token }) : undefined

  const gitDir = join(dir, '.git')
  if (!existsSync(gitDir)) {
    await git.init({ fs, dir, defaultBranch: 'main' })
  }

  const remotes = await git.listRemotes({ fs, dir })
  const origin = remotes.find(r => r.remote === 'origin')
  if (!origin) {
    await git.addRemote({ fs, dir, remote: 'origin', url: remoteUrl })
  } else if (origin.url !== remoteUrl) {
    await git.deleteRemote({ fs, dir, remote: 'origin' })
    await git.addRemote({ fs, dir, remote: 'origin', url: remoteUrl })
  }

  const status = await git.statusMatrix({ fs, dir })
  for (const [filepath, , workdir, stage] of status) {
    if (workdir === 0) {
      await git.remove({ fs, dir, filepath })
    } else if (workdir !== stage) {
      await git.add({ fs, dir, filepath })
    }
  }

  const statusAfterAdd = await git.statusMatrix({ fs, dir })
  const hasChanges = statusAfterAdd.some(([, head, , stage]) => head !== stage)
  if (hasChanges) {
    await git.commit({
      fs, dir,
      message: `upload: ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
      author: { name: authorName, email: authorEmail },
    })
  }

  await git.push({ fs, http, dir, remote: 'origin', onAuth })
  return { success: true, timestamp: new Date().toISOString() }
})

ipcMain.handle('git:pull', async () => {
  const dir = getVaultPath()
  const config = getConfig()
  const remoteUrl = config.gitRemoteUrl as string
  const token = config.gitToken as string
  const authorName = (config.gitAuthorName as string) || 'ZenMemo User'
  const authorEmail = (config.gitAuthorEmail as string) || 'user@zenmemo.local'

  if (!remoteUrl) throw new Error('Git remote URL not configured')
  const onAuth = token ? () => ({ username: 'x-access-token', password: token }) : undefined

  const gitDir = join(dir, '.git')
  if (!existsSync(gitDir)) throw new Error('Git not initialized')

  await git.fetch({ fs, http, dir, remote: 'origin', singleBranch: true, onAuth })

  const branches = await git.listBranches({ fs, dir, remote: 'origin' })
  if (branches.includes('main')) {
    await git.merge({
      fs, dir,
      ours: 'main',
      theirs: 'origin/main',
      author: { name: authorName, email: authorEmail },
    })
  }

  return { success: true, timestamp: new Date().toISOString() }
})

ipcMain.handle('git:sync', async (_event, commitMessage?: string) => {
  const dir = getVaultPath()
  const config = getConfig()
  const remoteUrl = config.gitRemoteUrl as string
  const token = config.gitToken as string
  const authorName = (config.gitAuthorName as string) || 'ZenMemo User'
  const authorEmail = (config.gitAuthorEmail as string) || 'user@zenmemo.local'

  if (!remoteUrl) throw new Error('Git 仓库地址未配置')

  const onAuth = token ? () => ({ username: 'x-access-token', password: token }) : undefined

  // Ensure git is initialized
  const gitDir = join(dir, '.git')
  if (!existsSync(gitDir)) {
    await git.init({ fs, dir, defaultBranch: 'main' })
    await git.addRemote({ fs, dir, remote: 'origin', url: remoteUrl })
  }

  // Check if remote exists, update if needed
  const remotes = await git.listRemotes({ fs, dir })
  const origin = remotes.find(r => r.remote === 'origin')
  if (!origin) {
    await git.addRemote({ fs, dir, remote: 'origin', url: remoteUrl })
  } else if (origin.url !== remoteUrl) {
    await git.deleteRemote({ fs, dir, remote: 'origin' })
    await git.addRemote({ fs, dir, remote: 'origin', url: remoteUrl })
  }

  // Stage all changes
  const status = await git.statusMatrix({ fs, dir })
  for (const [filepath, head, workdir, stage] of status) {
    if (workdir !== stage || head !== workdir) {
      if (workdir === 0) {
        await git.remove({ fs, dir, filepath })
      } else {
        await git.add({ fs, dir, filepath })
      }
    }
  }

  // Commit if there are staged changes
  const statusAfterAdd = await git.statusMatrix({ fs, dir })
  const hasChanges = statusAfterAdd.some(([, head, , stage]) => head !== stage)
  if (hasChanges) {
    const msg = commitMessage || `sync: ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`
    await git.commit({
      fs,
      dir,
      message: msg,
      author: { name: authorName, email: authorEmail }
    })
  }

  // Fetch
  try {
    await git.fetch({ fs, http, dir, remote: 'origin', singleBranch: true, onAuth })
  } catch (e: unknown) {
    const err = e as Error
    if (!err.message?.includes('Could not find')) throw e
  }

  // Check if remote branch exists
  const branches = await git.listBranches({ fs, dir, remote: 'origin' })
  if (branches.includes('main')) {
    // Merge remote
    try {
      await git.merge({
        fs,
        dir,
        ours: 'main',
        theirs: 'origin/main',
        author: { name: authorName, email: authorEmail }
      })
    } catch (e: unknown) {
      const err = e as Error
      if (err.message?.includes('CONFLICT') || err.message?.includes('Merge conflict')) {
        mainWindow?.webContents.send('git:conflict', err.message)
        throw new Error('合并冲突，请手动解决')
      }
    }
  }

  // Push
  await git.push({ fs, http, dir, remote: 'origin', onAuth })

  return { success: true, timestamp: new Date().toISOString() }
})

ipcMain.handle('git:status', async () => {
  const dir = getVaultPath()
  const gitDir = join(dir, '.git')
  if (!existsSync(gitDir)) return { initialized: false, changes: 0 }

  const status = await git.statusMatrix({ fs, dir })
  const changes = status.filter(([, head, workdir]) => head !== workdir).length
  return { initialized: true, changes }
})

ipcMain.handle('git:testConnection', async (_event, url: string, token: string) => {
  try {
    const info = await git.getRemoteInfo({
      http,
      url,
      onAuth: () => ({ username: 'x-access-token', password: token })
    })
    return { success: true, refs: Object.keys(info.refs || {}).length }
  } catch (e: unknown) {
    const err = e as Error
    return { success: false, error: err.message }
  }
})

// Search (simple grep-based for MVP)
ipcMain.handle('search:query', (_event, query: string) => {
  const vaultPath = getVaultPath()
  const results: Array<{ filePath: string; title: string; snippet: string; score: number }> = []
  const queryLower = query.toLowerCase()

  function searchDir(dirPath: string) {
    if (!existsSync(dirPath)) return
    const entries = readdirSync(dirPath, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue
      const fullPath = join(dirPath, entry.name)
      if (entry.isDirectory()) {
        searchDir(fullPath)
      } else if (entry.name.endsWith('.md')) {
        const content = readFileSync(fullPath, 'utf-8')
        const contentLower = content.toLowerCase()
        const idx = contentLower.indexOf(queryLower)
        if (idx !== -1) {
          const { data } = matter(content)
          const start = Math.max(0, idx - 40)
          const end = Math.min(content.length, idx + query.length + 40)
          const snippet = (start > 0 ? '...' : '') + content.slice(start, end) + (end < content.length ? '...' : '')
          results.push({
            filePath: fullPath.replace(vaultPath + '/', ''),
            title: (data.title as string) || entry.name.replace('.md', ''),
            snippet,
            score: entry.name.toLowerCase().includes(queryLower) ? 2 : 1
          })
        }
      }
    }
  }
  searchDir(vaultPath)
  results.sort((a, b) => b.score - a.score)
  return results.slice(0, 50)
})

// Import
ipcMain.handle('import:selectFolder', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory'],
    title: '选择要导入的文件夹'
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

ipcMain.handle('import:scan', (_event, sourcePath: string) => {
  let totalFiles = 0
  let totalSize = 0
  function scan(dirPath: string) {
    const entries = readdirSync(dirPath, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue
      const fullPath = join(dirPath, entry.name)
      if (entry.isDirectory()) {
        scan(fullPath)
      } else if (entry.name.endsWith('.md')) {
        totalFiles++
        totalSize += statSync(fullPath).size
      }
    }
  }
  scan(sourcePath)
  return { totalFiles, totalSize }
})

ipcMain.handle('import:execute', (_event, sourcePath: string, keepStructure: boolean) => {
  const vaultPath = getVaultPath()
  let imported = 0

  function copyDir(src: string, destBase: string) {
    const entries = readdirSync(src, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue
      const srcPath = join(src, entry.name)
      if (entry.isDirectory()) {
        copyDir(srcPath, join(destBase, entry.name))
      } else if (entry.name.endsWith('.md')) {
        const destDir = keepStructure ? destBase : join(vaultPath, 'inbox')
        if (!existsSync(destDir)) mkdirSync(destDir, { recursive: true })
        const destFile = join(destDir, entry.name)
        if (!existsSync(destFile)) {
          const content = readFileSync(srcPath, 'utf-8')
          writeFileSync(destFile, content)
          imported++
        }
      }
    }
  }

  if (keepStructure) {
    copyDir(sourcePath, vaultPath)
  } else {
    copyDir(sourcePath, join(vaultPath, 'inbox'))
  }

  return { imported }
})

// Theme
ipcMain.handle('theme:get', () => {
  const config = getConfig()
  return (config.theme as string) || 'system'
})

ipcMain.handle('theme:set', (_event, theme: string) => {
  const config = getConfig()
  config.theme = theme
  saveConfig(config)
  return true
})

// ─── App Lifecycle ───────────────────────────────────────

app.whenReady().then(() => {
  ensureVault(getVaultPath())
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
