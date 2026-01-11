# 快速入门指南 - Skill Manager MCP

## 前置要求

- Node.js (v18 或更高版本)
- Git
- Cursor IDE
- 网络连接（首次运行）

## 安装步骤（5 分钟）

### 第 1 步：安装和编译 (2 分钟)

```bash
cd /Users/chenzixin/skill-manager-mcp
npm install
npm run build
```

### 第 2 步：配置环境 (1 分钟)

```bash
cp .env.example .env
```

编辑 `.env` 文件（可选，但推荐）：

```env
GITHUB_TOKEN=ghp_your_token_here  # 替换为你的 GitHub token
```

获取 GitHub Token：
1. 访问 https://github.com/settings/tokens
2. 点击 "Generate new token (classic)"
3. 选择 `repo` 权限
4. 生成并复制 token

### 第 3 步：配置 Cursor (2 分钟)

找到你的 Cursor 配置文件：

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`

打开该文件并添加：

```json
{
  "mcpServers": {
    "skill-manager": {
      "command": "node",
      "args": ["/Users/chenzixin/skill-manager-mcp/dist/index.js"],
      "env": {
        "GITHUB_TOKEN": "你的 GitHub token"
      }
    }
  }
}
```

**注意**: 使用绝对路径，替换 `/Users/chenzixin/skill-manager-mcp` 为你的实际路径。

### 第 4 步：重启 Cursor

完全退出并重新启动 Cursor。

## 首次启动（1-3 分钟）

启动时你会看到以下日志：

```
Starting Skill Manager MCP Server...
Initializing official skills...
[Sync] First-time setup: cloning official skills repository...
[Sync] Cloning repository from https://github.com/anthropics/skills.git...
[Sync] Clone completed in X.XXs
Successfully initialized 16 official skills
Skill Manager MCP Server started successfully
```

**注意**: 首次启动需要克隆官方 Skills 仓库（约 12MB），可能需要 1-3 分钟，取决于网络速度。

## 验证安装

在 Cursor 中输入以下命令：

1. **检查同步状态**
   ```
   sync_status()
   ```

   应该看到类似：
   ```json
   {
     "officialSkillsCount": 16,
     "customSkillsCount": 0,
     "lastUpdate": "2026-01-11T08:42:34.798Z",
     "needsUpdate": false,
     "officialRepoUrl": "https://github.com/anthropics/skills.git"
   }
   ```

2. **列出所有 Skills**
   ```
   list_all_skills()
   ```

   应该看到 16 个官方 Skills。

3. **分析当前项目**
   ```
   analyze_project()
   ```

   应该看到项目分析和推荐。

## 常见问题

### Q: Cursor 启动后看不到工具？
A: 检查以下几点：
1. 配置文件路径是否正确（绝对路径）
2. `dist/index.js` 是否存在
3. Cursor 是否完全重启
4. 检查 Cursor 日志是否有错误消息

### Q: 首次启动很慢？
A: 这是正常的。首次启动需要：
1. 克隆 anthropics/skills 仓库（~12MB）
2. 扫描所有 Skills
3. 构建索引
4. 保存缓存

后续启动会很快（~0.1 秒），因为使用缓存。

### Q: 看到 "Git is not installed" 错误？
A: 安装 Git：
- macOS: `xcode-select --install` 或从 https://git-scm.com 下载
- 或在 Terminal 运行 `git --version` 检查

### Q: 网络问题导致克隆失败？
A:
1. 检查网络连接
2. 尝试访问 https://github.com/anthropics/skills
3. 检查防火墙设置
4. 如果使用代理，确保 Git 已配置

### Q: 达到 GitHub API 速率限制？
A: 在 `.env` 中添加 GitHub Token：
```env
GITHUB_TOKEN=ghp_your_token_here
```

### Q: 想使用不同的官方 Skills 仓库？
A: 在 `.env` 中设置：
```env
OFFICIAL_SKILLS_REPO=your-username/your-repo
```

### Q: 如何更新官方 Skills？
A: 有两种方式：
1. 自动：每 7 天自动检查更新（可配置）
2. 手动：在 Cursor 中调用 `update_official_skills()`

## 下一步

安装成功后，你可以：

1. **查看所有可用 Skills**
   - `list_all_skills(filter="关键词")`
   - `get_official_skills(category="分类")`

2. **获取项目推荐**
   - `analyze_project(directory="/path/to/project")`

3. **下载新 Skills**
   - `download_skill(repo="user/repo", skillPath="skills/skill-name")`

4. **创建自定义 Skills**
   - `create_skill(name="my-skill", description="描述", category="分类")`

## 示例工作流

### 场景 1：新 React 项目

```bash
# 你刚创建了一个 React 项目，想找相关 Skills

# 在 Cursor 中：
analyze_project()

# 输出示例：
{
  "projectContext": {
    "languages": ["TypeScript", "JavaScript"],
    "frameworks": ["React"],
    "dependencies": ["react", "react-dom", ...],
    "patterns": ["file-operations", "testing"]
  },
  "recommendations": [
    {
      "skill": {...},
      "score": 95,
      "reason": "matches your project language and framework"
    }
  ]
}
```

### 场景 2：处理 PDF 文档

```bash
# 你需要处理 PDF 文档

# 在 Cursor 中：
list_all_skills(filter="pdf")

# 找到 pdf skill，然后：
download_skill(repo="anthropics/skills", skillPath="skills/pdf")

# 现在 pdf skill 可用了！
```

### 场景 3：创建自定义 Skill

```bash
# 你想创建一个代码审查 Skill

# 在 Cursor 中：
create_skill(
  name="code-review",
  description="Review code following team coding standards",
  category="development"
)

# Skill 模板已创建在 ~/.claude/skills/code-review/
# 你可以编辑 SKILL.md 来添加自定义逻辑
```

## 卸载

如需卸载：

1. 从 Cursor 配置中移除 skill-manager 配置
2. 重启 Cursor
3. 可选：删除项目目录和缓存
   ```bash
   rm -rf /path/to/skill-manager-mcp
   rm -rf ~/.claude/skills-official
   rm -rf ~/.claude/skill-manager-cache
   ```

## 需要帮助？

- 查看 README.md - 英文文档
- 查看 USAGE_CN.md - 详细中文使用指南
- 查看 CURSOR_SETUP.md - Cursor 配置详细指南

---

**祝使用愉快！** 🎉
