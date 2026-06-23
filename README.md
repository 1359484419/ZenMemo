# ZenMemo

> 极简个人知识库 — 写作像记事本一样简单，同步只需一个按钮。

## 特性

- **极简编辑器** — 所见即所得 Markdown，支持双链 `[[]]`、标签 `#tag`、代码高亮
- **一键 Git 同步** — 内置 Git 引擎，一个按钮完成 pull + commit + push
- **AI Agent 记忆** — 本地 REST API，让 Claude Code 等 AI 工具把知识库当长期记忆
- **全平台** — macOS / Windows / iOS / Android（移动端开发中）

## 安装

前往 [Releases](../../releases) 下载最新版本：

- **macOS**: `ZenMemo-x.x.x-arm64.dmg`

## 开发

```bash
# 安装依赖
pnpm install

# 启动开发模式
cd apps/desktop && npx electron-vite dev

# 构建
npx electron-vite build

# 打包 macOS DMG
npx electron-builder --mac
```

## 项目结构

```
zenmemo/
├── packages/
│   └── core/          # 核心逻辑（Git 同步、Markdown 解析、类型定义）
├── apps/
│   └── desktop/       # Electron 桌面端
│       ├── src/main/      # 主进程
│       ├── src/preload/   # Preload 脚本
│       └── src/renderer/  # React UI
└── docs/              # 产品设计 & 技术架构文档
```

## License

MIT
