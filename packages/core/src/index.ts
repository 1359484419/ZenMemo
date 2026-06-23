// @zenmemo/core — 统一导出

export type {
  Note,
  NoteMetadata,
  SyncStatus,
  SyncResult,
  GitConfig,
  FileEntry,
  SearchResult,
} from './types.js';

export { parseNote, serializeNote, generateSlug } from './markdown.js';

export { DEFAULT_DIRS, DEFAULT_GITIGNORE, DEFAULT_README } from './vault.js';

export { GitSyncEngine } from './git-sync.js';
export type { GitSyncOptions } from './git-sync.js';
