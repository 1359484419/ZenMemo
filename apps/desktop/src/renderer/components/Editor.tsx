import React, { useEffect, useRef, useCallback } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Link from '@tiptap/extension-link'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Image from '@tiptap/extension-image'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import { common, createLowlight } from 'lowlight'
import { useAppStore } from '../stores/app-store'
import { useLocale } from '../i18n'

const lowlight = createLowlight(common)

async function handleImageFile(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = async () => {
      const dataUrl = reader.result as string
      const base64 = dataUrl.split(',')[1]
      const relativePath = await window.api.file.saveImage(base64, file.name)
      const localDataUrl = await window.api.file.readImageAsDataUrl(relativePath)
      resolve(localDataUrl)
    }
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(file)
  })
}

export default function Editor() {
  const { activeFile, saving, updateBodyHtml, updateTitle, saveActiveFile } = useAppStore()
  const { t } = useLocale()
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isSettingContent = useRef(false)
  const editorRef = useRef<ReturnType<typeof useEditor>>(null)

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
      Image.configure({
        inline: false,
        allowBase64: true,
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
    editorProps: {
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items
        if (!items) return false
        for (const item of items) {
          if (item.type.startsWith('image/')) {
            event.preventDefault()
            const file = item.getAsFile()
            if (file) {
              handleImageFile(file).then(dataUrl => {
                if (dataUrl && editorRef.current) {
                  editorRef.current.chain().focus().setImage({ src: dataUrl }).run()
                }
              })
            }
            return true
          }
        }
        return false
      },
      handleDrop: (view, event) => {
        const files = event.dataTransfer?.files
        if (!files || files.length === 0) return false
        for (const file of files) {
          if (file.type.startsWith('image/')) {
            event.preventDefault()
            handleImageFile(file).then(dataUrl => {
              if (dataUrl && editorRef.current) {
                editorRef.current.chain().focus().setImage({ src: dataUrl }).run()
              }
            })
            return true
          }
        }
        return false
      },
    },
  })

  editorRef.current = editor

  // Sync editor content when activeFile changes
  useEffect(() => {
    if (editor && activeFile) {
      isSettingContent.current = true
      editor.commands.setContent(activeFile.bodyHtml || '')
      isSettingContent.current = false
    }
  }, [editor, activeFile?.path])

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [])

  // Cmd+S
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
        <div className="flex items-center gap-3">
          <span>{t('editor.chars', { count: wordCount })}</span>
          <button
            onClick={async () => {
              const files = await window.api.file.uploadAttachment()
              if (!files.length || !editor) return
              for (const file of files) {
                if (file.isImage) {
                  const dataUrl = await window.api.file.readImageAsDataUrl(file.path)
                  if (dataUrl) {
                    editor.chain().focus().setImage({ src: dataUrl }).run()
                  }
                } else {
                  editor.chain().focus().insertContent(
                    `<a href="${file.path}">${file.name}</a>`
                  ).run()
                }
              }
              updateBodyHtml(editor.getHTML())
              debouncedSave()
            }}
            className="flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors hover:bg-black/5 hover:text-text/70 dark:hover:bg-white/5 dark:hover:text-text-dark/70"
            title={t('editor.attachment')}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M7 2v7M4 6l3 3 3-3M2 10v1.5A1.5 1.5 0 0 0 3.5 13h7a1.5 1.5 0 0 0 1.5-1.5V10" />
            </svg>
            {t('editor.attachment')}
          </button>
        </div>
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
