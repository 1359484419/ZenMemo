// @zenmemo/core — Git 同步引擎

import git, { type FsClient, type HttpClient } from 'isomorphic-git';
import type { GitConfig, SyncResult, SyncStatus } from './types.js';

export interface GitSyncOptions {
  fs: FsClient;
  http: HttpClient;
  dir: string;
  onProgress?: (phase: string, loaded: number, total: number) => void;
  onAuth?: (url: string) => { username?: string; password?: string };
}

const CONFIG_FILE = '.zenmemo/git-config.json';

export class GitSyncEngine {
  private fs: FsClient;
  private http: HttpClient;
  private dir: string;
  private onProgress?: GitSyncOptions['onProgress'];
  private onAuth?: GitSyncOptions['onAuth'];
  private status: SyncStatus = 'unconfigured';
  private config: GitConfig | null = null;

  constructor(options: GitSyncOptions) {
    this.fs = options.fs;
    this.http = options.http;
    this.dir = options.dir;
    this.onProgress = options.onProgress;
    this.onAuth = options.onAuth;
  }

  /**
   * 初始化 Git 仓库（如果尚未初始化）
   */
  async init(): Promise<void> {
    try {
      await git.init({ fs: this.fs, dir: this.dir, defaultBranch: 'main' });
    } catch {
      // 已初始化则忽略
    }
    await this.loadConfig();
  }

  /**
   * 保存 Git 配置到 .zenmemo/git-config.json
   */
  async configure(config: GitConfig): Promise<void> {
    this.config = config;
    const configDir = `${this.dir}/.zenmemo`;
    try {
      await (this.fs as any).promises.mkdir(configDir, { recursive: true });
    } catch {
      // 目录已存在
    }
    await (this.fs as any).promises.writeFile(
      `${this.dir}/${CONFIG_FILE}`,
      JSON.stringify(config, null, 2),
      'utf8',
    );

    // 设置 git user 信息
    await git.setConfig({ fs: this.fs, dir: this.dir, path: 'user.name', value: config.authorName });
    await git.setConfig({ fs: this.fs, dir: this.dir, path: 'user.email', value: config.authorEmail });

    if (config.remoteUrl) {
      try {
        await git.addRemote({ fs: this.fs, dir: this.dir, remote: 'origin', url: config.remoteUrl });
      } catch {
        // remote 已存在则删除重建
        await git.deleteRemote({ fs: this.fs, dir: this.dir, remote: 'origin' });
        await git.addRemote({ fs: this.fs, dir: this.dir, remote: 'origin', url: config.remoteUrl });
      }
    }

    this.status = 'idle';
  }

  /**
   * 执行完整同步流程: add → commit → fetch → merge → push
   */
  async sync(): Promise<SyncResult> {
    if (!this.config) {
      return { status: 'unconfigured', message: 'Git not configured', timestamp: now() };
    }

    this.status = 'syncing';
    try {
      // Stage all changes
      const matrix = await git.statusMatrix({ fs: this.fs, dir: this.dir });
      for (const [filepath, headStatus, workdirStatus, stageStatus] of matrix) {
        if (workdirStatus !== headStatus || stageStatus !== workdirStatus) {
          if (workdirStatus === 0) {
            await git.remove({ fs: this.fs, dir: this.dir, filepath });
          } else {
            await git.add({ fs: this.fs, dir: this.dir, filepath });
          }
        }
      }

      // Commit if there are staged changes
      let filesChanged = 0;
      const updatedMatrix = await git.statusMatrix({ fs: this.fs, dir: this.dir });
      const hasChanges = updatedMatrix.some(([, h, , s]) => h !== s);
      if (hasChanges) {
        await git.commit({
          fs: this.fs,
          dir: this.dir,
          message: `vault sync ${now()}`,
          author: {
            name: this.config.authorName,
            email: this.config.authorEmail,
          },
        });
        filesChanged = updatedMatrix.filter(([, h, , s]) => h !== s).length;
      }

      // Fetch + merge + push (仅在配置了 remote 时)
      if (this.config.remoteUrl) {
        const authCallback = this.buildOnAuth();

        await git.fetch({
          fs: this.fs,
          http: this.http,
          dir: this.dir,
          remote: 'origin',
          onProgress: this.onProgress
            ? ({ phase, loaded, total }) => this.onProgress!(phase, loaded, total ?? 0)
            : undefined,
          onAuth: authCallback,
        });

        try {
          await git.merge({
            fs: this.fs,
            dir: this.dir,
            ours: 'main',
            theirs: 'remotes/origin/main',
            author: {
              name: this.config.authorName,
              email: this.config.authorEmail,
            },
          });
        } catch {
          this.status = 'conflict';
          return { status: 'conflict', message: 'Merge conflict detected', filesChanged, timestamp: now() };
        }

        await git.push({
          fs: this.fs,
          http: this.http,
          dir: this.dir,
          remote: 'origin',
          onProgress: this.onProgress
            ? ({ phase, loaded, total }) => this.onProgress!(phase, loaded, total ?? 0)
            : undefined,
          onAuth: authCallback,
        });
      }

      this.status = 'idle';
      return { status: 'idle', message: 'Sync complete', filesChanged, timestamp: now() };
    } catch (err) {
      this.status = 'error';
      const message = err instanceof Error ? err.message : String(err);
      return { status: 'error', message, timestamp: now() };
    }
  }

  /**
   * 获取当前同步状态
   */
  getStatus(): SyncStatus {
    return this.status;
  }

  /**
   * 克隆远程仓库
   */
  async clone(url: string, dir: string): Promise<void> {
    await git.clone({
      fs: this.fs,
      http: this.http,
      dir,
      url,
      singleBranch: true,
      depth: 1,
      onProgress: this.onProgress
        ? ({ phase, loaded, total }) => this.onProgress!(phase, loaded, total ?? 0)
        : undefined,
      onAuth: this.buildOnAuth(),
    });
  }

  // --- private helpers ---

  private async loadConfig(): Promise<void> {
    try {
      const raw = await (this.fs as any).promises.readFile(`${this.dir}/${CONFIG_FILE}`, 'utf8');
      this.config = JSON.parse(raw) as GitConfig;
      this.status = 'idle';
    } catch {
      this.config = null;
      this.status = 'unconfigured';
    }
  }

  private buildOnAuth(): ((url: string) => { username?: string; password?: string }) | undefined {
    if (this.onAuth) return this.onAuth;
    if (this.config?.token) {
      return () => ({ username: this.config!.token!, password: 'x-oauth-basic' });
    }
    return undefined;
  }
}

function now(): string {
  return new Date().toISOString();
}
