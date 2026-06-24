declare global {
  interface Window {
    api: {
      vault: {
        getPath(): Promise<string>
        setPath(p: string): Promise<string>
        selectPath(): Promise<string | null>
        openInFinder(): Promise<boolean>
        init(): Promise<string>
      }
      file: {
        tree(): Promise<FileNode[]>
        read(p: string): Promise<string | null>
        write(p: string, c: string): Promise<boolean>
        delete(p: string): Promise<boolean>
        rename(o: string, n: string): Promise<boolean>
        createDir(p: string): Promise<boolean>
        saveImage(base64: string, fileName: string): Promise<string>
        readImageAsDataUrl(p: string): Promise<string | null>
        uploadAttachment(): Promise<Array<{ name: string; path: string; isImage: boolean }>>
      }
      note: {
        parse(c: string): Promise<{ metadata: Record<string, unknown>; body: string }>
        serialize(m: Record<string, unknown>, b: string): Promise<string>
      }
      config: {
        get(): Promise<Record<string, unknown>>
        set(k: string, v: unknown): Promise<boolean>
        setAll(c: Record<string, unknown>): Promise<boolean>
      }
      git: {
        init(): Promise<boolean>
        clone(u: string, d: string, t?: string): Promise<boolean>
        push(): Promise<{ success: boolean; timestamp: string }>
        pull(): Promise<{ success: boolean; timestamp: string }>
        sync(m?: string): Promise<{ success: boolean; timestamp: string }>
        status(): Promise<{ initialized: boolean; changes: number }>
        testConnection(u: string, t: string): Promise<{ success: boolean; error?: string }>
        onConflict(cb: (m: string) => void): void
      }
      search: {
        query(q: string): Promise<SearchResult[]>
      }
      import: {
        selectFolder(): Promise<string | null>
        scan(p: string): Promise<{ totalFiles: number; totalSize: number }>
        execute(p: string, k: boolean): Promise<{ imported: number }>
      }
      theme: {
        get(): Promise<string>
        set(t: string): Promise<boolean>
      }
    }
  }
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

export {}
