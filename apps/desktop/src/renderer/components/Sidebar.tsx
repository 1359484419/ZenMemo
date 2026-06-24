import React, { useState } from 'react'
import { useAppStore } from '../stores/app-store'
import { useLocale, dirName } from '../i18n'

interface FileNode {
  name: string
  path: string
  type: 'file' | 'directory'
  children?: FileNode[]
}

export default function Sidebar() {
  const { fileTree, activeFile, sidebarOpen, openFile, createNote } = useAppStore()
  const { t } = useLocale()

  if (!sidebarOpen) return null

  return (
    <div className="flex h-full w-60 flex-shrink-0 flex-col border-r border-border bg-sidebar dark:border-border-dark dark:bg-sidebar-dark">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-text/40 dark:text-text-dark/40">
          {t('sidebar.notes')}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => createNote()}
            className="rounded p-1 text-text/50 hover:bg-black/5 hover:text-text dark:text-text-dark/50 dark:hover:bg-white/5 dark:hover:text-text-dark"
            title={t('sidebar.newNote')}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M7 2v10M2 7h10" />
            </svg>
          </button>
          <NewFolderButton />
        </div>
      </div>

      {/* Inbox shortcut */}
      <button
        className="mx-2 mb-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-text/70 hover:bg-black/5 dark:text-text-dark/70 dark:hover:bg-white/5"
        onClick={() => createNote('inbox')}
        title={t('sidebar.inbox')}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="1" y="3" width="12" height="9" rx="1.5" />
          <path d="M1 8h4l1 1.5h2L9 8h4" />
        </svg>
        <span>{t('sidebar.inbox')}</span>
      </button>

      {/* File tree */}
      <div className="flex-1 overflow-y-auto px-1 pb-2">
        {fileTree.length === 0 ? (
          <div className="px-3 py-8 text-center text-xs text-text/30 dark:text-text-dark/30">
            {t('sidebar.noNotes')}
          </div>
        ) : (
          fileTree.map(node => (
            <TreeNode
              key={node.path}
              node={node}
              activeFilePath={activeFile?.path ?? null}
              onOpenFile={openFile}
              onCreateNote={createNote}
              depth={0}
            />
          ))
        )}
      </div>
    </div>
  )
}

function NewFolderButton() {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const loadFileTree = useAppStore(s => s.loadFileTree)
  const { t } = useLocale()

  const handleCreate = async () => {
    if (name.trim()) {
      await window.api.file.createDir(name.trim())
      await loadFileTree()
    }
    setCreating(false)
    setName('')
  }

  if (creating) {
    return (
      <input
        autoFocus
        value={name}
        onChange={e => setName(e.target.value)}
        onBlur={handleCreate}
        onKeyDown={e => {
          if (e.key === 'Enter') handleCreate()
          if (e.key === 'Escape') {
            setCreating(false)
            setName('')
          }
        }}
        className="w-24 rounded border border-border bg-bg px-1.5 py-0.5 text-xs dark:border-border-dark dark:bg-bg-dark"
        placeholder={t('sidebar.folderName')}
      />
    )
  }

  return (
    <button
      onClick={() => setCreating(true)}
      className="rounded p-1 text-text/50 hover:bg-black/5 hover:text-text dark:text-text-dark/50 dark:hover:bg-white/5 dark:hover:text-text-dark"
      title={t('sidebar.newFolder')}
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M1 3.5A1.5 1.5 0 0 1 2.5 2h3l1.5 1.5h4.5A1.5 1.5 0 0 1 13 5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 1 11V3.5z" />
      </svg>
    </button>
  )
}

function TreeNode({
  node,
  activeFilePath,
  onOpenFile,
  onCreateNote,
  depth,
}: {
  node: FileNode
  activeFilePath: string | null
  onOpenFile: (path: string) => void
  onCreateNote: (folder?: string) => void
  depth: number
}) {
  const [expanded, setExpanded] = useState(depth < 1)
  const isActive = node.path === activeFilePath
  const isDir = node.type === 'directory'
  const deleteFile = useAppStore(s => s.deleteFile)
  const { t } = useLocale()

  const displayName = isDir
    ? dirName(node.path)
    : node.name.replace(/\.md$/, '')

  return (
    <div>
      <div
        className={`group flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-sm transition-colors ${
          isActive
            ? 'bg-accent/10 text-accent'
            : 'text-text/70 hover:bg-black/5 dark:text-text-dark/70 dark:hover:bg-white/5'
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => {
          if (isDir) {
            setExpanded(!expanded)
          } else {
            onOpenFile(node.path)
          }
        }}
      >
        {/* Icon */}
        {isDir ? (
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className={`flex-shrink-0 transition-transform ${expanded ? 'rotate-90' : ''}`}
          >
            <path d="M5 3l4 4-4 4" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" className="flex-shrink-0">
            <rect x="2" y="1" width="10" height="12" rx="1" />
            <path d="M4 5h6M4 7.5h6M4 10h3" />
          </svg>
        )}

        {/* Name */}
        <span className="flex-1 truncate">{displayName}</span>

        {/* Hover actions */}
        <div className="hidden items-center gap-0.5 group-hover:flex">
          {isDir && (
            <button
              onClick={e => {
                e.stopPropagation()
                onCreateNote(node.path)
              }}
              className="rounded p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
              title={t('sidebar.addNoteHere')}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M6 2v8M2 6h8" />
              </svg>
            </button>
          )}
          {!isDir && (
            <button
              onClick={e => {
                e.stopPropagation()
                if (confirm(t('sidebar.deleteConfirm', { name: displayName }))) {
                  deleteFile(node.path)
                }
              }}
              className="rounded p-0.5 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              title="Delete"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M2 3h8M4 3V2h4v1M3 3v7a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1V3" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Children */}
      {isDir && expanded && node.children && (
        <div>
          {node.children.map(child => (
            <TreeNode
              key={child.path}
              node={child}
              activeFilePath={activeFilePath}
              onOpenFile={onOpenFile}
              onCreateNote={onCreateNote}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}
