import * as fs from 'fs/promises';
import * as path from 'path';
import { checkGitInstalled, cloneRepo, fetchUpdates, hasNewCommits, pullLatest } from '../utils/git.js';
import { ensureDir, exists } from '../utils/file.js';
import { saveSkillIndex, loadSkillIndex, saveLastUpdate, loadLastUpdate } from '../utils/cache.js';
import { scanSkillsDirectory } from './analyzer.js';
import { SkillInfo, CloneProgress, CloneResult, UpdateResult } from '../types/skill.js';

export class SyncManager {
  private officialSkillsDir: string;
  private cacheDir: string;
  private autoUpdateInterval: number;
  private repoUrl: string;

  constructor(
    officialSkillsDir: string,
    cacheDir: string,
    autoUpdateInterval: number,
    repoUrl: string
  ) {
    this.officialSkillsDir = officialSkillsDir;
    this.cacheDir = cacheDir;
    this.autoUpdateInterval = autoUpdateInterval;
    this.repoUrl = repoUrl;
  }

  async initialize(onProgress?: (message: string) => void): Promise<CloneResult> {
    const startTime = Date.now();

    // Check if git is installed
    const gitInstalled = await checkGitInstalled();
    if (!gitInstalled) {
      return {
        success: false,
        skillsCount: 0,
        duration: 0,
        error: 'Git is not installed. Please install Git to use this feature.',
      };
    }

    // Ensure cache directory exists
    await ensureDir(this.cacheDir);

    // Check if official skills directory exists
    const officialSkillsExist = await exists(this.officialSkillsDir);

    if (!officialSkillsExist) {
      // First time: clone the repository
      if (onProgress) onProgress('First-time setup: cloning official skills repository...');
      await cloneRepo(this.repoUrl, this.officialSkillsDir, onProgress);

      // Scan skills and build index
      const skills = await scanSkillsDirectory(this.officialSkillsDir, 'official');

      await saveSkillIndex(new Map(skills.map((s) => [s.name, s])), new Map(), this.cacheDir);
      await saveLastUpdate(new Date().toISOString(), this.cacheDir);

      const duration = Date.now() - startTime;
      return {
        success: true,
        skillsCount: skills.length,
        duration,
      };
    } else {
      // Directory exists: check for updates
      const shouldUpdate = await this.checkUpdateNeeded();

      if (shouldUpdate) {
        if (onProgress) onProgress('Checking for updates...');
        const updateResult = await this.update();

        if (!updateResult.updated) {
          return {
            success: true,
            skillsCount: await this.getSkillsCount(),
            duration: Date.now() - startTime,
          };
        }

        return {
          success: true,
          skillsCount: await this.getSkillsCount(),
          duration: Date.now() - startTime,
        };
      } else {
        // Load existing index
        if (onProgress) onProgress('Loading skills index...');
        const index = await loadSkillIndex(this.cacheDir);

        if (!index) {
          // No index found, rebuild it
          const skills = await scanSkillsDirectory(this.officialSkillsDir, 'official');
          await saveSkillIndex(new Map(skills.map((s) => [s.name, s])), new Map(), this.cacheDir);
          return {
            success: true,
            skillsCount: skills.length,
            duration: Date.now() - startTime,
          };
        }

        return {
          success: true,
          skillsCount: index.official.size,
          duration: Date.now() - startTime,
        };
      }
    }
  }

  async checkUpdateNeeded(): Promise<boolean> {
    const lastUpdate = await loadLastUpdate(this.cacheDir);

    if (!lastUpdate) {
      return true;
    }

    const lastUpdateDate = new Date(lastUpdate);
    const daysSinceUpdate = (Date.now() - lastUpdateDate.getTime()) / (1000 * 60 * 60 * 24);

    return daysSinceUpdate >= this.autoUpdateInterval;
  }

  async update(force: boolean = false): Promise<UpdateResult> {
    if (!force && !(await this.checkUpdateNeeded())) {
      return {
        updated: false,
        error: 'No update needed',
      };
    }

    try {
      // Fetch updates
      await fetchUpdates(this.officialSkillsDir);

      // Check if there are new commits
      const hasNew = await hasNewCommits(this.officialSkillsDir);

      if (!hasNew) {
        return {
          updated: false,
          error: 'Already up to date',
        };
      }

      // Pull latest changes
      await pullLatest(this.officialSkillsDir);

      // Rebuild index
      const skills = await scanSkillsDirectory(this.officialSkillsDir, 'official');

      // Get old index to compare
      const oldIndex = await loadSkillIndex(this.cacheDir);

      // Save new index
      await saveSkillIndex(new Map(skills.map((s) => [s.name, s])), new Map(), this.cacheDir);
      await saveLastUpdate(new Date().toISOString(), this.cacheDir);

      // Compare to find new/updated skills
      const newSkills: string[] = [];
      const updatedSkills: string[] = [];

      if (oldIndex) {
        for (const skill of skills) {
          const oldSkill = oldIndex.official.get(skill.name);
          if (!oldSkill) {
            newSkills.push(skill.name);
          } else {
            // Simple check: if files changed, consider it updated
            if (JSON.stringify(oldSkill.files) !== JSON.stringify(skill.files)) {
              updatedSkills.push(skill.name);
            }
          }
        }
      }

      return {
        updated: true,
        newSkills,
        updatedSkills,
      };
    } catch (error: any) {
      return {
        updated: false,
        error: error.message,
      };
    }
  }

  async getSkillsCount(): Promise<number> {
    const index = await loadSkillIndex(this.cacheDir);
    return index?.official.size || 0;
  }

  async getOfficialSkills(): Promise<Map<string, SkillInfo>> {
    const index = await loadSkillIndex(this.cacheDir);
    return index?.official || new Map();
  }
}
