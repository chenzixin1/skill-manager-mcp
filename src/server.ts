import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { loadConfig } from './config.js';
import { SyncManager } from './skills/sync-manager.js';
import { Downloader } from './skills/downloader.js';
import { Recommender } from './skills/recommender.js';
import { scanSkillsDirectory } from './skills/analyzer.js';
import { SkillInfo, SyncStatus, ProjectContext, Recommendation, DownloadResult } from './types/skill.js';
import { OFFICIAL_SKILLS_REPO_URL } from './constants/urls.js';
import { loadLastUpdate } from './utils/cache.js';

let syncManager: SyncManager;
let downloader: Downloader;
let recommender: Recommender;
let config = loadConfig();

async function main() {
  console.error('Starting Skill Manager MCP Server...');

  // Initialize components
  syncManager = new SyncManager(
    config.officialSkillsDir,
    config.cacheDir,
    config.autoUpdateInterval,
    OFFICIAL_SKILLS_REPO_URL
  );

  downloader = new Downloader(config.customSkillsDir);
  recommender = new Recommender();

  // Initialize official skills (auto-sync)
  console.error('Initializing official skills...');
  const initResult = await syncManager.initialize((message) => {
    console.error(`[Sync] ${message}`);
  });

  if (initResult.success) {
    console.error(`Successfully initialized ${initResult.skillsCount} official skills`);
  } else {
    console.error(`Failed to initialize official skills: ${initResult.error}`);
  }

  // Create MCP server
  const server = new Server(
    {
      name: 'skill-manager',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // List tools
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: [
        {
          name: 'get_official_skills',
          description: 'Get all official skills from the automatically synced repository',
          inputSchema: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                description: 'Optional: Filter by category',
              },
              filter: {
                type: 'string',
                description: 'Optional: Filter by keyword',
              },
            },
          },
        },
        {
          name: 'get_custom_skills',
          description: 'Get all custom skills from your local directory',
          inputSchema: {
            type: 'object',
            properties: {
              directory: {
                type: 'string',
                description: 'Optional: Custom directory path (defaults to ~/.claude/skills)',
              },
              filter: {
                type: 'string',
                description: 'Optional: Filter by keyword',
              },
            },
          },
        },
        {
          name: 'list_all_skills',
          description: 'Get all available skills (official + custom)',
          inputSchema: {
            type: 'object',
            properties: {
              filter: {
                type: 'string',
                description: 'Optional: Filter by keyword',
              },
              source: {
                type: 'string',
                enum: ['official', 'custom', 'all'],
                description: 'Optional: Filter by source (defaults to all)',
              },
            },
          },
        },
        {
          name: 'analyze_project',
          description: 'Analyze the current project and recommend suitable skills',
          inputSchema: {
            type: 'object',
            properties: {
              directory: {
                type: 'string',
                description: 'Project root directory (defaults to current directory)',
              },
              includeOfficial: {
                type: 'boolean',
                description: 'Include official skills in recommendations (defaults to true)',
              },
              includeCustom: {
                type: 'boolean',
                description: 'Include custom skills in recommendations (defaults to true)',
              },
            },
          },
        },
        {
          name: 'download_skill',
          description: 'Download a skill from GitHub to your custom directory',
          inputSchema: {
            type: 'object',
            properties: {
              repo: {
                type: 'string',
                description: 'GitHub repository (e.g., "user/repo")',
              },
              skillPath: {
                type: 'string',
                description: 'Skill path in repository (e.g., "skills/my-skill")',
              },
              targetDir: {
                type: 'string',
                description: 'Target directory (defaults to ~/.claude/skills)',
              },
            },
            required: ['repo'],
          },
        },
        {
          name: 'update_official_skills',
          description: 'Manually trigger an update of the official skills repository',
          inputSchema: {
            type: 'object',
            properties: {
              force: {
                type: 'boolean',
                description: 'Force update even if not needed (defaults to false)',
              },
            },
          },
        },
        {
          name: 'create_skill',
          description: 'Create a new skill template',
          inputSchema: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                description: 'Skill name',
              },
              description: {
                type: 'string',
                description: 'Skill description',
              },
              category: {
                type: 'string',
                description: 'Optional: Skill category',
              },
              targetDir: {
                type: 'string',
                description: 'Target directory (defaults to ~/.claude/skills)',
              },
            },
            required: ['name', 'description'],
          },
        },
        {
          name: 'sync_status',
          description: 'Get synchronization status information',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
      ],
    };
  });

  // Handle tool calls
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      switch (name) {
        case 'get_official_skills':
          return await handleGetOfficialSkills(args);

        case 'get_custom_skills':
          return await handleGetCustomSkills(args);

        case 'list_all_skills':
          return await handleListAllSkills(args);

        case 'analyze_project':
          return await handleAnalyzeProject(args);

        case 'download_skill':
          return await handleDownloadSkill(args);

        case 'update_official_skills':
          return await handleUpdateOfficialSkills(args);

        case 'create_skill':
          return await handleCreateSkill(args);

        case 'sync_status':
          return await handleSyncStatus();

        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    } catch (error: any) {
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${error.message}`,
          },
        ],
      };
    }
  });

  // Start server
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Skill Manager MCP Server started successfully');
}

async function handleGetOfficialSkills(args: any): Promise<any> {
  const officialSkills = await syncManager.getOfficialSkills();
  let skills = Array.from(officialSkills.values());

  // Apply filter if provided
  if (args.filter) {
    const filter = args.filter.toLowerCase();
    skills = skills.filter(
      (skill) =>
        skill.name.toLowerCase().includes(filter) ||
        skill.description.toLowerCase().includes(filter) ||
        (skill.category && skill.category.toLowerCase().includes(filter))
    );
  }

  // Apply category filter if provided
  if (args.category) {
    const category = args.category.toLowerCase();
    skills = skills.filter(
      (skill) => skill.category?.toLowerCase() === category
    );
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(
          {
            count: skills.length,
            skills: skills.map((s) => ({
              ...s,
              source: '[Official]',
            })),
          },
          null,
          2
        ),
      },
    ],
  };
}

async function handleGetCustomSkills(args: any): Promise<any> {
  const directory = args.directory || config.customSkillsDir;
  const customSkills = await scanSkillsDirectory(directory, 'custom');

  let skills = customSkills;

  // Apply filter if provided
  if (args.filter) {
    const filter = args.filter.toLowerCase();
    skills = skills.filter(
      (skill) =>
        skill.name.toLowerCase().includes(filter) ||
        skill.description.toLowerCase().includes(filter) ||
        (skill.category && skill.category.toLowerCase().includes(filter))
    );
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(
          {
            count: skills.length,
            skills: skills.map((s) => ({
              ...s,
              source: '[Custom]',
            })),
          },
          null,
          2
        ),
      },
    ],
  };
}

async function handleListAllSkills(args: any): Promise<any> {
  const source = args.source || 'all';
  let skills: SkillInfo[] = [];

  if (source === 'official' || source === 'all') {
    const officialSkills = await syncManager.getOfficialSkills();
    skills = skills.concat(Array.from(officialSkills.values()));
  }

  if (source === 'custom' || source === 'all') {
    const customSkills = await scanSkillsDirectory(config.customSkillsDir, 'custom');
    skills = skills.concat(customSkills);
  }

  // Apply filter if provided
  if (args.filter) {
    const filter = args.filter.toLowerCase();
    skills = skills.filter(
      (skill) =>
        skill.name.toLowerCase().includes(filter) ||
        skill.description.toLowerCase().includes(filter) ||
        (skill.category && skill.category.toLowerCase().includes(filter))
    );
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(
          {
            count: skills.length,
            skills: skills.map((s) => ({
              ...s,
              source: s.source === 'official' ? '[Official]' : '[Custom]',
            })),
          },
          null,
          2
        ),
      },
    ],
  };
}

async function handleAnalyzeProject(args: any): Promise<any> {
  const directory = args.directory || process.cwd();
  const includeOfficial = args.includeOfficial !== false;
  const includeCustom = args.includeCustom !== false;

  // Analyze project
  const projectContext = await recommender.analyzeProject(directory);

  // Get skills to recommend from
  let skillsToRecommend: SkillInfo[] = [];

  if (includeOfficial) {
    const officialSkills = await syncManager.getOfficialSkills();
    skillsToRecommend = skillsToRecommend.concat(Array.from(officialSkills.values()));
  }

  if (includeCustom) {
    const customSkills = await scanSkillsDirectory(config.customSkillsDir, 'custom');
    skillsToRecommend = skillsToRecommend.concat(customSkills);
  }

  // Get recommendations
  const recommendations = await recommender.recommendSkills(projectContext, skillsToRecommend);

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(
          {
            projectContext,
            recommendations,
          },
          null,
          2
        ),
      },
    ],
  };
}

async function handleDownloadSkill(args: any): Promise<any> {
  const { repo, skillPath, targetDir } = args;

  if (!repo) {
    throw new Error('Repository is required');
  }

  const result = await downloader.downloadSkillFromGitHub(repo, skillPath, targetDir);

  if (!result.success) {
    throw new Error(result.error);
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}

async function handleUpdateOfficialSkills(args: any): Promise<any> {
  const force = args.force || false;

  const result = await syncManager.update(force);

  if (!result.updated) {
    throw new Error(result.error || 'Update failed');
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}

async function handleCreateSkill(args: any): Promise<any> {
  const { name, description, category, targetDir } = args;

  if (!name || !description) {
    throw new Error('Name and description are required');
  }

  const result = await downloader.createSkillTemplate(name, description, category, targetDir);

  if (!result.success) {
    throw new Error(result.error);
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}

async function handleSyncStatus(): Promise<any> {
  const officialSkills = await syncManager.getOfficialSkills();
  const customSkills = await scanSkillsDirectory(config.customSkillsDir, 'custom');

  const lastUpdate = await loadLastUpdate(config.cacheDir);

  const status: SyncStatus = {
    officialSkillsCount: officialSkills.size,
    customSkillsCount: customSkills.length,
    lastUpdate: lastUpdate || 'Never',
    needsUpdate: await syncManager.checkUpdateNeeded(),
    officialRepoUrl: OFFICIAL_SKILLS_REPO_URL,
  };

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(status, null, 2),
      },
    ],
  };
}

main().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
