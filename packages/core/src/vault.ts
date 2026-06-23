// @zenmemo/core — 知识库管理常量

/**
 * 默认目录结构
 */
export const DEFAULT_DIRS: string[] = [
  'inbox',
  'notes/tech',
  'notes/reading',
  'notes/ideas',
  'notes/journal',
  'projects',
  'agent-memory/user',
  'agent-memory/feedback',
  'agent-memory/insights',
  'agent-memory/reference',
  'attachments',
  'templates',
];

/**
 * 默认 .gitignore 内容
 */
export const DEFAULT_GITIGNORE = `# OS
.DS_Store
Thumbs.db

# Editor
.obsidian/workspace.json
.obsidian/workspace-mobile.json

# Build artifacts
node_modules/
dist/

# Secrets
.env
.env.*
`;

/**
 * 默认 README.md 内容
 */
export const DEFAULT_README = `# ZenMemo Vault

This is a ZenMemo knowledge vault. Structure:

- **inbox/** — Quick capture, unsorted notes
- **notes/** — Organized notes (tech, reading, ideas, journal)
- **projects/** — Project-specific notes
- **agent-memory/** — AI agent memory storage
- **attachments/** — Images and other files
- **templates/** — Note templates
`;
