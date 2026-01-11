# Skill Manager MCP - 使用指南

## 概述

Skill Manager MCP 是一个 Model Context Protocol (MCP) 服务器，用于管理 Claude Skills，具有以下功能：

1. **自动同步官方 Skills**：首次启动时自动克隆 `anthropics/skills` 仓库，并定期更新
2. **智能推荐**：分析你的项目并推荐合适的 Skills
3. **一键下载**：从 GitHub 下载 Skills 到你的自定义目录
4. **自定义 Skills**：管理你自己的 Skills 与官方 Skills 一同使用
5. **Skill 模板**：创建新的 Skill 模板

## 快速开始

### 1. 安装依赖并编译

```bash
cd skill-manager-mcp
npm install
npm run build
```

### 2. 配置环境变量（可选）

复制 `.env.example` 到 `.env` 并配置：

```env
GITHUB_TOKEN=ghp_your_token_here
OFFICIAL_SKILLS_REPO=anthropics/skills
OFFICIAL_SKILLS_DIR=/Users/yourname/.claude/skills-official/skills
CUSTOM_SKILLS_DIR=/Users/yourname/.claude/skills
CACHE_DIR=/Users/yourname/.claude/skill-manager-cache
AUTO_UPDATE_INTERVAL=7
FORCE_INITIAL_CLONE=false
```

### 3. 配置 Cursor

在你的 Cursor 配置文件中添加：

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "skill-manager": {
      "command": "node",
      "args": ["/absolute/path/to/skill-manager-mcp/dist/index.js"],
      "env": {
        "GITHUB_TOKEN": "your-github-token-here"
      }
    }
  }
}
```

### 4. 启动 Cursor

重启 Cursor，服务器将自动：
- 首次启动时克隆官方 Skills 仓库（可能需要几分钟）
- 构建所有 Skills 的索引
- 以后启动时检查更新

## 可用工具

### `get_official_skills`

获取所有官方 Skills（自动同步）。

**参数**：
- `category` (可选)：按分类过滤
- `filter` (可选)：按关键词过滤

**示例**：
```
get_official_skills(filter="document", category="document")
```

### `get_custom_skills`

获取所有自定义 Skills。

**参数**：
- `directory` (可选)：自定义目录路径
- `filter` (可选)：按关键词过滤

### `list_all_skills`

获取所有可用 Skills（官方 + 自定义）。

**参数**：
- `filter` (可选)：按关键词过滤
- `source` (可选)：按来源过滤 (`official` | `custom` | `all`)

**示例**：
```
list_all_skills(filter="api", source="official")
```

### `analyze_project`

分析当前项目并推荐合适的 Skills。

**参数**：
- `directory` (可选)：项目根目录（默认当前目录）
- `includeOfficial` (可选)：是否包含官方 Skills（默认 true）
- `includeCustom` (可选)：是否包含自定义 Skills（默认 true）

**返回**：
- `projectContext`：项目分析（语言、框架、依赖、模式）
- `recommendations`：推荐列表，包含：
  - 匹配度分数 (0-100)
  - 推荐理由
  - 匹配详情

**示例**：
```
analyze_project(directory="/Users/yourname/my-project")
```

### `download_skill`

从 GitHub 下载 Skill 到自定义目录。

**参数**：
- `repo` (必需)：GitHub 仓库 (如 "anthropics/skills")
- `skillPath` (可选)：Skill 路径 (如 "skills/docx")
- `targetDir` (可选)：目标目录（默认 `~/.claude/skills`）

**示例**：
```
download_skill(repo="anthropics/skills", skillPath="skills/docx")
```

### `update_official_skills`

手动触发官方 Skills 仓库更新。

**参数**：
- `force` (可选)：强制更新（默认 false）

### `create_skill`

创建新的 Skill 模板。

**参数**：
- `name` (必需)：Skill 名称
- `description` (必需)：Skill 描述
- `category` (可选)：Skill 分类
- `targetDir` (可选)：目标目录

**示例**：
```
create_skill(name="my-custom-skill", description="My custom skill", category="development")
```

### `sync_status`

获取同步状态信息。

**返回**：
- `officialSkillsCount`：官方 Skills 数量
- `customSkillsCount`：自定义 Skills 数量
- `lastUpdate`：上次更新时间
- `needsUpdate`：是否需要更新
- `officialRepoUrl`：官方仓库 URL

## 推荐系统

推荐系统分析你的项目基于：

1. **语言**：TypeScript, JavaScript, Python, Go, Rust 等
2. **框架**：React, Vue, Next.js, Express, NestJS 等
3. **依赖**：从 `package.json` 或 `requirements.txt` 提取
4. **代码模式**：API 端点、数据库查询、测试等
5. **目录结构**：`tests/`, `docs/`, `api/` 等

**推荐评分**：
- 30% - 语言匹配
- 25% - 框架匹配
- 20% - 代码模式匹配
- 15% - 依赖匹配
- 10% - 目录结构匹配

## 目录结构

```
~/.claude/
├── skills/              # 你的自定义 Skills
├── skills-official/     # 官方 Skills（自动管理）
│   └── skills/          # Skills 子目录
└── skill-manager-cache/ # MCP 服务器缓存
    ├── index.json       # Skills 索引
    └── last-update.txt # 上次更新时间戳
```

## 使用示例

### 示例 1：新项目推荐

你刚创建了一个 React 项目，需要推荐 Skills：

1. 在 Cursor 中询问："分析我的项目并推荐适合的 Skills"
2. Cursor 会自动调用 `analyze_project` 工具
3. 检测到 React + TypeScript
4. 推荐相关 Skills：
   - `frontend-design` (匹配度 95%)
   - `web-artifacts-builder` (匹配度 88%)
5. 你可以选择下载这些 Skills

### 示例 2：查看所有可用 Skills

你想看看有什么可用的 Skills：

```
list_all_skills()
```

或者过滤特定类型：

```
list_all_skills(filter="document")
list_all_skills(source="official")
```

### 示例 3：下载特定 Skill

你发现了官方的 `pdf` Skill，想使用它：

```
download_skill(repo="anthropics/skills", skillPath="skills/pdf")
```

Skill 将被下载到你的自定义 Skills 目录。

### 示例 4：创建自己的 Skill

你想创建一个自定义 Skill：

```
create_skill(
  name="code-review",
  description="Review code following team standards",
  category="development"
)
```

将在你的自定义 Skills 目录中创建模板。

## 故障排除

### Git 未安装

错误消息：`Git is not installed`

解决方案：从 https://git-scm.com/ 安装 Git

### 网络问题

克隆官方仓库失败：

- 检查网络连接
- 验证能否访问 GitHub
- 检查防火墙设置

### 磁盘空间不足

需要约 100MB 空间用于官方 Skills 仓库：

- 检查磁盘可用空间
- 清理不需要的文件

### Token 限制

没有 GitHub token 可能会达到 API 速率限制：

- 在 `.env` 中添加 `GITHUB_TOKEN`
- 在 https://github.com/settings/tokens 创建个人访问令牌
- 选择 `repo` 范围（只读即可）

## 高级功能

### 自定义更新间隔

在 `.env` 中设置更新间隔（天数）：

```env
AUTO_UPDATE_INTERVAL=3  # 每 3 天检查一次更新
```

### 强制重新克隆

如果你需要重新克隆官方仓库：

```env
FORCE_INITIAL_CLONE=true
```

或者删除现有的官方 Skills 目录：

```bash
rm -rf ~/.claude/skills-official
```

### 手动触发更新

任何时候都可以在 Cursor 中调用：

```
update_official_skills(force=true)
```

## 开发

### 构建

```bash
npm run build
```

### 测试

```bash
# 测试同步
node test.js

# 测试推荐系统
node test-recommendation.js

# 测试自定义项目
node test-recommendation.js /path/to/your/project
```

### 监视模式

```bash
npm run watch
```

## 许可证

MIT
