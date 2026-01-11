import * as fs from 'fs/promises';
import * as path from 'path';
import { exists, ensureDir } from '../utils/file.js';
import { CloneProgress, DownloadResult } from '../types/skill.js';
import { cloneRepo } from '../utils/git.js';
import { analyzeSkillDirectory } from './analyzer.js';

export class Downloader {
  private customSkillsDir: string;

  constructor(customSkillsDir: string) {
    this.customSkillsDir = customSkillsDir;
  }

  async downloadSkillFromGitHub(
    repo: string,
    skillPath?: string,
    targetDir?: string
  ): Promise<DownloadResult> {
    try {
      const targetDirectory = targetDir || this.customSkillsDir;
      await ensureDir(targetDirectory);

      if (skillPath) {
        // Download specific skill from repository
        const skillName = path.basename(skillPath);
        const tempDir = path.join(targetDirectory, `temp-${skillName}-${Date.now()}`);
        const finalDir = path.join(targetDirectory, skillName);

        if (await exists(finalDir)) {
          return {
            success: false,
            skillPath: '',
            error: `Skill '${skillName}' already exists`,
          };
        }

        // Clone entire repo to temp directory
        await cloneRepo(`https://github.com/${repo}.git`, tempDir);

        // Move specific skill to final location
        const sourceSkillDir = path.join(tempDir, skillPath);
        await fs.rename(sourceSkillDir, finalDir);

        // Cleanup temp directory
        await fs.rm(tempDir, { recursive: true, force: true });

        // Validate the downloaded skill
        const skillInfo = await analyzeSkillDirectory(finalDir, 'custom');
        if (!skillInfo) {
          await fs.rm(finalDir, { recursive: true, force: true });
          return {
            success: false,
            skillPath: '',
            error: 'Downloaded skill is invalid (missing or invalid SKILL.md)',
          };
        }

        return {
          success: true,
          skillPath: finalDir,
        };
      } else {
        // Download entire repository
        const repoName = repo.split('/')[1];
        const finalDir = path.join(targetDirectory, repoName);

        if (await exists(finalDir)) {
          return {
            success: false,
            skillPath: '',
            error: `Repository '${repoName}' already exists`,
          };
        }

        await cloneRepo(`https://github.com/${repo}.git`, finalDir);

        return {
          success: true,
          skillPath: finalDir,
        };
      }
    } catch (error: any) {
      return {
        success: false,
        skillPath: '',
        error: error.message,
      };
    }
  }

  async validateDownloadedSkill(skillDir: string): Promise<boolean> {
    const skillInfo = await analyzeSkillDirectory(skillDir, 'custom');
    return skillInfo !== null;
  }

  async createSkillTemplate(
    name: string,
    description: string,
    category?: string,
    targetDir?: string
  ): Promise<DownloadResult> {
    try {
      const targetDirectory = targetDir || this.customSkillsDir;
      await ensureDir(targetDirectory);

      const skillDir = path.join(targetDirectory, name);

      if (await exists(skillDir)) {
        return {
          success: false,
          skillPath: '',
          error: `Skill '${name}' already exists`,
        };
      }

      await ensureDir(skillDir);

      // Create SKILL.md with template
      const skillMdContent = `---
name: ${name}
description: ${description}
${category ? `category: ${category}\n` : ''}---
# ${name}

## Overview
${description}

## When to Use This Skill
Use this skill when you need to...

## Instructions
1. First step...
2. Second step...
3. Final step...

## Examples
\`\`\`
Example usage here
\`\`\`
`;

      await fs.writeFile(path.join(skillDir, 'SKILL.md'), skillMdContent, 'utf-8');

      // Create scripts directory
      const scriptsDir = path.join(skillDir, 'scripts');
      await ensureDir(scriptsDir);

      // Create example script
      const exampleScript = `#!/usr/bin/env node
/**
 * Example utility script for ${name}
 */

console.log('This is an example script for ${name}');

export function main() {
  // Your code here
}

if (require.main === module) {
  main();
}
`;

      await fs.writeFile(path.join(scriptsDir, 'example.js'), exampleScript, 'utf-8');

      return {
        success: true,
        skillPath: skillDir,
      };
    } catch (error: any) {
      return {
        success: false,
        skillPath: '',
        error: error.message,
      };
    }
  }
}
