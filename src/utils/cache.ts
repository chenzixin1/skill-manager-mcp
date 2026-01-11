import * as fs from 'fs/promises';
import * as path from 'path';
import { SkillInfo } from '../types/skill.js';

export class SkillCache {
  private cache: Map<string, SkillInfo> = new Map();
  private maxCacheSize = 100;

  get(key: string): SkillInfo | undefined {
    return this.cache.get(key);
  }

  set(key: string, value: SkillInfo): void {
    if (this.cache.size >= this.maxCacheSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }
    this.cache.set(key, value);
  }

  has(key: string): boolean {
    return this.cache.has(key);
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }
}

export async function saveSkillIndex(
  official: Map<string, SkillInfo>,
  custom: Map<string, SkillInfo>,
  cacheDir: string
): Promise<void> {
  const indexData = {
    official: Array.from(official.entries()),
    custom: Array.from(custom.entries()),
    lastBuilt: new Date().toISOString(),
  };

  await fs.writeFile(
    path.join(cacheDir, 'index.json'),
    JSON.stringify(indexData, null, 2),
    'utf-8'
  );
}

export async function loadSkillIndex(
  cacheDir: string
): Promise<{ official: Map<string, SkillInfo>; custom: Map<string, SkillInfo>; lastBuilt: string } | null> {
  try {
    const content = await fs.readFile(path.join(cacheDir, 'index.json'), 'utf-8');
    const data = JSON.parse(content);
    return {
      official: new Map(data.official),
      custom: new Map(data.custom),
      lastBuilt: data.lastBuilt,
    };
  } catch {
    return null;
  }
}

export async function saveLastUpdate(timestamp: string, cacheDir: string): Promise<void> {
  await fs.writeFile(
    path.join(cacheDir, 'last-update.txt'),
    timestamp,
    'utf-8'
  );
}

export async function loadLastUpdate(cacheDir: string): Promise<string | null> {
  try {
    return await fs.readFile(path.join(cacheDir, 'last-update.txt'), 'utf-8');
  } catch {
    return null;
  }
}

export async function clearCache(cacheDir: string): Promise<void> {
  try {
    await fs.rm(cacheDir, { recursive: true, force: true });
  } catch {
    // Cache directory might not exist
  }
}
