import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // Vault
  vault: {
    getPath: () => ipcRenderer.invoke('vault:getPath'),
    setPath: (path: string) => ipcRenderer.invoke('vault:setPath', path),
    selectPath: () => ipcRenderer.invoke('vault:selectPath'),
    openInFinder: () => ipcRenderer.invoke('vault:openInFinder'),
    init: () => ipcRenderer.invoke('vault:init'),
  },

  // File operations
  file: {
    tree: () => ipcRenderer.invoke('file:tree'),
    read: (path: string) => ipcRenderer.invoke('file:read', path),
    write: (path: string, content: string) => ipcRenderer.invoke('file:write', path, content),
    delete: (path: string) => ipcRenderer.invoke('file:delete', path),
    rename: (oldPath: string, newPath: string) => ipcRenderer.invoke('file:rename', oldPath, newPath),
    createDir: (path: string) => ipcRenderer.invoke('file:createDir', path),
    saveImage: (base64: string, fileName: string) => ipcRenderer.invoke('file:saveImage', base64, fileName),
    readImageAsDataUrl: (path: string) => ipcRenderer.invoke('file:readImageAsDataUrl', path),
    uploadAttachment: () => ipcRenderer.invoke('file:uploadAttachment'),
  },

  // Note operations
  note: {
    parse: (content: string) => ipcRenderer.invoke('note:parse', content),
    serialize: (metadata: Record<string, unknown>, body: string) => ipcRenderer.invoke('note:serialize', metadata, body),
  },

  // Config
  config: {
    get: () => ipcRenderer.invoke('config:get'),
    set: (key: string, value: unknown) => ipcRenderer.invoke('config:set', key, value),
    setAll: (config: Record<string, unknown>) => ipcRenderer.invoke('config:setAll', config),
  },

  // Git sync
  git: {
    init: () => ipcRenderer.invoke('git:init'),
    clone: (url: string, dir: string, token?: string) => ipcRenderer.invoke('git:clone', url, dir, token),
    push: () => ipcRenderer.invoke('git:push'),
    pull: () => ipcRenderer.invoke('git:pull'),
    sync: (message?: string) => ipcRenderer.invoke('git:sync', message),
    status: () => ipcRenderer.invoke('git:status'),
    testConnection: (url: string, token: string) => ipcRenderer.invoke('git:testConnection', url, token),
    onConflict: (callback: (message: string) => void) => {
      ipcRenderer.on('git:conflict', (_event, message) => callback(message))
    },
  },

  // Search
  search: {
    query: (q: string) => ipcRenderer.invoke('search:query', q),
  },

  // Import
  import: {
    selectFolder: () => ipcRenderer.invoke('import:selectFolder'),
    scan: (path: string) => ipcRenderer.invoke('import:scan', path),
    execute: (path: string, keepStructure: boolean) => ipcRenderer.invoke('import:execute', path, keepStructure),
  },

  // Theme
  theme: {
    get: () => ipcRenderer.invoke('theme:get'),
    set: (theme: string) => ipcRenderer.invoke('theme:set', theme),
  },
}

contextBridge.exposeInMainWorld('api', api)

export type API = typeof api
