# Skill Manager MCP Server

A Model Context Protocol (MCP) server for managing Claude Skills with automatic synchronization from the official repository.

## Features

- **Auto-Sync Official Skills**: Automatically clones and keeps the official `anthropics/skills` repository up-to-date
- **Smart Recommendations**: Analyze your project and get intelligent skill recommendations
- **Download Skills**: Download skills from GitHub with one command
- **Custom Skills**: Manage your own custom skills alongside official ones
- **Skill Templates**: Create new skills from templates

## Installation

1. Clone this repository:
```bash
git clone <your-repo-url>
cd skill-manager-mcp
```

2. Install dependencies:
```bash
npm install
```

3. Build the project:
```bash
npm run build
```

## Configuration

Copy `.env.example` to `.env` and configure:

```env
# GitHub Personal Access Token (optional, for higher rate limits)
GITHUB_TOKEN=ghp_your_token_here

# Official Skills repository
OFFICIAL_SKILLS_REPO=anthropics/skills

# Local directories
OFFICIAL_SKILLS_DIR=/Users/$(whoami)/.claude/skills-official
CUSTOM_SKILLS_DIR=/Users/$(whoami)/.claude/skills
CACHE_DIR=/Users/chenzixin/.claude/skill-manager-cache

# Auto-update interval in days
AUTO_UPDATE_INTERVAL=7

# Force clone on first start even if directory exists
FORCE_INITIAL_CLONE=false
```

## Usage with Cursor

Add this MCP server to your Cursor's `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "skill-manager": {
      "command": "node",
      "args": ["/absolute/path/to/skill-manager-mcp/dist/index.js"],
      "env": {
        "GITHUB_TOKEN": "your-github-token"
      }
    }
  }
}
```

Restart Cursor and the server will automatically:
1. Clone the official skills repository on first start
2. Build an index of all available skills
3. Check for updates periodically (default: 7 days)

## Available Tools

### `get_official_skills`
Get all official skills from the automatically synced repository.

**Parameters:**
- `category` (optional): Filter by category
- `filter` (optional): Filter by keyword

**Example:**
```
get_official_skills(filter="api", category="testing")
```

### `get_custom_skills`
Get all custom skills from your local directory.

**Parameters:**
- `directory` (optional): Custom directory path
- `filter` (optional): Filter by keyword

### `list_all_skills`
Get all available skills (official + custom).

**Parameters:**
- `filter` (optional): Filter by keyword
- `source` (optional): Filter by source ('official', 'custom', or 'all')

### `analyze_project`
Analyze current project and recommend suitable skills.

**Parameters:**
- `directory` (optional): Project root directory (defaults to current)
- `includeOfficial` (optional): Include official skills (default: true)
- `includeCustom` (optional): Include custom skills (default: true)

**Returns:**
- `projectContext`: Analysis of your project (languages, frameworks, dependencies, patterns)
- `recommendations`: List of recommended skills with match scores and reasons

### `download_skill`
Download a skill from GitHub to your custom directory.

**Parameters:**
- `repo` (required): GitHub repository (e.g., "user/repo")
- `skillPath` (optional): Skill path in repository (e.g., "skills/my-skill")
- `targetDir` (optional): Target directory

**Example:**
```
download_skill(repo="anthropics/skills", skillPath="skills/docx")
```

### `update_official_skills`
Manually trigger an update of the official skills repository.

**Parameters:**
- `force` (optional): Force update even if not needed (default: false)

### `create_skill`
Create a new skill template.

**Parameters:**
- `name` (required): Skill name
- `description` (required): Skill description
- `category` (optional): Skill category
- `targetDir` (optional): Target directory

### `sync_status`
Get synchronization status information.

**Returns:**
- `officialSkillsCount`: Number of official skills
- `customSkillsCount`: Number of custom skills
- `lastUpdate`: Last update timestamp
- `needsUpdate`: Whether an update is needed
- `officialRepoUrl`: Official repository URL

## Development

### Build
```bash
npm run build
```

### Run
```bash
npm start
```

### Watch mode
```bash
npm run watch
```

## Directory Structure

```
~/.claude/
├── skills/              # Your custom skills
├── skills-official/     # Official skills (auto-managed)
└── skill-manager-cache/ # MCP server cache
    ├── index.json       # Skills index
    └── last-update.txt  # Last update timestamp
```

## Recommendations

The smart recommendation system analyzes your project based on:
- **Languages**: TypeScript, JavaScript, Python, Go, etc.
- **Frameworks**: React, Vue, Next.js, Express, NestJS, etc.
- **Dependencies**: Packages from package.json
- **Code Patterns**: API endpoints, database queries, testing, etc.
- **Directory Structure**: tests/, docs/, api/, etc.

Each recommendation includes:
- **Score**: Match percentage (0-100)
- **Reason**: Why this skill was recommended
- **Match Details**: Project analysis details

## Troubleshooting

### Git not installed
The server requires Git to be installed. Install it from https://git-scm.com/

### Network issues
If cloning fails, check your internet connection and GitHub accessibility.

### Disk space
Ensure you have enough disk space for the official skills repository (~100MB).

### Token limits
Without a GitHub token, you may hit API rate limits. Add a personal access token to `.env`.

## License

MIT
