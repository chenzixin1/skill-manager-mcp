# Example Cursor Configuration for Skill Manager MCP

To add this MCP server to Cursor, add the following to your Cursor's configuration file:

## macOS
Location: `~/Library/Application Support/Claude/claude_desktop_config.json`

## Windows
Location: `%APPDATA%\Claude\claude_desktop_config.json`

## Configuration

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

## Complete Configuration

For full configuration with all environment variables:

```json
{
  "mcpServers": {
    "skill-manager": {
      "command": "node",
      "args": ["/absolute/path/to/skill-manager-mcp/dist/index.js"],
      "env": {
        "GITHUB_TOKEN": "ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
        "OFFICIAL_SKILLS_REPO": "anthropics/skills",
        "OFFICIAL_SKILLS_DIR": "/Users/yourusername/.claude/skills-official/skills",
        "CUSTOM_SKILLS_DIR": "/Users/yourusername/.claude/skills",
        "CACHE_DIR": "/Users/yourusername/.claude/skill-manager-cache",
        "AUTO_UPDATE_INTERVAL": "7",
        "FORCE_INITIAL_CLONE": "false"
      }
    }
  }
}
```

## Getting GitHub Token (Optional but Recommended)

1. Go to https://github.com/settings/tokens
2. Click "Generate new token (classic)"
3. Give it a descriptive name (e.g., "Skill Manager MCP")
4. Select scopes: `repo` (read-only is sufficient)
5. Generate and copy the token
6. Paste it in the `GITHUB_TOKEN` field

**Note**: Without a token, the server will still work but may hit GitHub API rate limits.

## Troubleshooting

### Server not starting
- Check that the path to `dist/index.js` is correct and absolute
- Ensure Node.js is installed: `node --version`

### Official skills not downloading
- Check that Git is installed: `git --version`
- Verify internet connection and GitHub accessibility
- Check the server logs in Cursor for error messages

### Skills not showing up
- Restart Cursor after configuration
- Check that the server started successfully
- Use the `sync_status` tool to check sync status

### Permission errors
- Ensure the directories in your config are writable
- On macOS/Linux, check directory permissions
- Consider running with appropriate permissions or changing directory ownership

## Next Steps

After configuration:

1. Restart Cursor
2. Wait for the server to initialize (first time will clone the official skills repository)
3. You'll see log messages in Cursor showing progress
4. Once ready, use tools like:
   - `list_all_skills` to see all available skills
   - `analyze_project` to get recommendations
   - `download_skill` to add new skills
   - `create_skill` to create your own skills
