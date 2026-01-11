import * as dotenv from 'dotenv';
import * as path from 'path';
import * as os from 'os';
import { Config } from './types/config.js';

dotenv.config();

export function loadConfig(): Config {
  const homeDir = os.homedir();

  return {
    githubToken: process.env.GITHUB_TOKEN,
    officialSkillsRepo: process.env.OFFICIAL_SKILLS_REPO || 'anthropics/skills',
    officialSkillsDir: process.env.OFFICIAL_SKILLS_DIR || path.join(homeDir, '.claude', 'skills-official'),
    customSkillsDir: process.env.CUSTOM_SKILLS_DIR || path.join(homeDir, '.claude', 'skills'),
    cacheDir: process.env.CACHE_DIR || path.join(homeDir, '.claude', 'skill-manager-cache'),
    autoUpdateInterval: parseInt(process.env.AUTO_UPDATE_INTERVAL || '7', 10),
    forceInitialClone: process.env.FORCE_INITIAL_CLONE === 'true',
  };
}
