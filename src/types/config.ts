export interface Config {
  githubToken?: string;
  officialSkillsRepo: string;
  officialSkillsDir: string;
  customSkillsDir: string;
  cacheDir: string;
  autoUpdateInterval: number;
  forceInitialClone: boolean;
}
