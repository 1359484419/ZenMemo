import React, { useEffect, useRef, useCallback } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Link from '@tiptap/extension-link'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import { common, createLowlight } from 'lowlight'
import { useAppStore } from '../stores/app-store'
import { useLocale } from '../i18n'

const lowlight = createLowlight(common)

export default function Editor() {
  const { activeFile, saving, updateBodyHtml, updateTitle, saveActiveFile } = useAppStore()
  const { t } = useLocale()
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isSettingContent = useRef(false)

  const debouncedSave = useCallback(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      saveActiveFile()
    }, 2000)
  }, [saveActiveFile])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
      }),
      Placeholder.configure({
        placeholder: t('editor.placeholder'),
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'cursor-pointer',
        },
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      CodeBlockLowlight.configure({
        lowlight,
      }),
    ],
    content: '',
    onUpdate: ({ editor }) => {
      if (isSettingContent.current) return
      const html = editor.getHTML()
      updateBodyHtml(html)
      debouncedSave()
    },
  })

  // Sync editor content when activeFile changes (different file opened)
  useEffect(() => {
    if (editor && activeFile) {
      isSettingContent.current = true
      editor.commands.setContent(activeFile.bodyHtml || '')
      isSettingContent.current = false
    }
  }, [editor, activeFile?.path])

  // Cleanup debounce timer and save on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [])

  // Save on Cmd+S
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault()
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
        saveActiveFile()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [saveActiveFile])

  if (!activeFile) {
    return <WelcomeView />
  }

  const title =
    (activeFile.metadata.title as string) ||
    activeFile.path.split('/').pop()?.replace(/\.md$/, '') ||
    ''

  const wordCount = editor?.getText().length ?? 0

  const saveStatus = saving
    ? t('editor.saving')
    : activeFile.dirty
      ? t('editor.unsaved')
      : t('editor.saved')

  return (
    <div className="flex h-full flex-col">
      {/* Title */}
      <div className="border-b border-border/50 px-12 pt-8 pb-4 dark:border-border-dark/50">
        <input
          value={title}
          onChange={e => {
            updateTitle(e.target.value)
            debouncedSave()
          }}
          className="w-full bg-transparent text-2xl font-bold text-text outline-none placeholder:text-text/20 dark:text-text-dark dark:placeholder:text-text-dark/20"
          placeholder={t('editor.noteTitle')}
        />
      </div>

      {/* Editor */}
      <div className="tiptap-editor flex-1 overflow-y-auto px-12 py-4">
        <EditorContent editor={editor} />
      </div>

      {/* Status bar */}
      <div className="flex items-center justify-between border-t border-border/50 px-4 py-1.5 text-xs text-text/40 dark:border-border-dark/50 dark:text-text-dark/40">
        <span>{t('editor.chars', { count: wordCount })}</span>
        <span className={activeFile.dirty && !saving ? 'text-orange-500' : ''}>
          {saveStatus}
        </span>
      </div>
    </div>
  )
}

function WelcomeView() {
  const createNote = useAppStore(s => s.createNote)
  const { t } = useLocale()

  return (
    <div className="flex h-full flex-col items-center justify-center">
      <div className="mb-6 text-6xl opacity-20">🪷</div>
      <h2 className="mb-2 text-xl font-medium text-text/60 dark:text-text-dark/60">
        {t('welcome.title')}
      </h2>
      <p className="mb-6 text-sm text-text/40 dark:text-text-dark/40">
        {t('welcome.subtitle')}
      </p>
      <button
        onClick={() => createNote()}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
      >
        {t('welcome.newNote')}
      </button>
    </div>
  )
}
