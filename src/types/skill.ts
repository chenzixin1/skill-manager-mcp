export interface SkillInfo {
  name: string;
  description: string;
  path: string;
  source: 'official' | 'custom';
  allowedTools?: string[];
  model?: string;
  files: string[];
  hasScripts: boolean;
  category?: string;
  tags?: string[];
}

export interface SkillIndex {
  official: Map<string, SkillInfo>;
  custom: Map<string, SkillInfo>;
  lastBuilt: string;
}

export interface ProjectContext {
  languages: string[];
  frameworks: string[];
  dependencies: string[];
  patterns: string[];
  structure: Record<string, number>;
}

export interface Recommendation {
  skill: SkillInfo;
  score: number;
  reason: string;
  matchDetails: Record<string, any>;
}

export interface DownloadResult {
  success: boolean;
  skillPath: string;
  error?: string;
}

export interface CloneProgress {
  stage: 'cloning' | 'fetching' | 'checking' | 'complete';
  bytesReceived?: number;
  bytesTotal?: number;
  currentFile?: string;
  message?: string;
}

export interface CloneResult {
  success: boolean;
  skillsCount: number;
  duration: number;
  error?: string;
}

export interface UpdateResult {
  updated: boolean;
  newSkills?: string[];
  updatedSkills?: string[];
  error?: string;
}

export interface SyncStatus {
  officialSkillsCount: number;
  customSkillsCount: number;
  lastUpdate: string;
  needsUpdate: boolean;
  officialRepoUrl: string;
}
