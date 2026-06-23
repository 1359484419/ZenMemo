// @zenmemo/core — Markdown 工具函数

import matter from 'gray-matter';
import type { NoteMetadata } from './types.js';

/**
 * 解析 Markdown 文件，提取 frontmatter 和正文
 */
export function parseNote(content: string): { metadata: NoteMetadata; body: string } {
  const { data, content: body } = matter(content);
  return {
    metadata: data as NoteMetadata,
    body: body.trim(),
  };
}

/**
 * 将 metadata + body 序列化回带 frontmatter 的 Markdown 字符串
 */
export function serializeNote(metadata: NoteMetadata, body: string): string {
  return matter.stringify(body, metadata);
}

/**
 * 将标题转换为适合作为文件名的 slug
 * - 中文保留，英文转小写
 * - 空格/特殊字符替换为连字符
 * - 去除首尾连字符、合并连续连字符
 */
export function generateSlug(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}
