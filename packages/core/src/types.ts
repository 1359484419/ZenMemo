// @zenmemo/core — 核心类型定义

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  filePath: string;
  createdAt: string;
  updatedAt: string;
}

export interface NoteMetadata {
  title?: string;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export type SyncStatus = 'idle' | 'syncing' | 'conflict' | 'error' | 'unconfigured';

export interface SyncResult {
  status: SyncStatus;
  message?: string;
  filesChanged?: number;
  timestamp: string;
}

export interface GitConfig {
  remoteUrl: string;
  authMethod: 'token' | 'ssh' | 'none';
  token?: string;
  authorName: string;
  authorEmail: string;
  autoSync: boolean;
}

export interface FileEntry {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileEntry[];
}

export interface SearchResult {
  filePath: string;
  title: string;
  snippet: string;
  score: number;
  tags: string[];
}
