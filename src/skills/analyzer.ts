import * as fs from 'fs/promises';
import * as path from 'path';
import { exists } from '../utils/file.js';
import { SkillInfo } from '../types/skill.js';

export async function parseSkillMarkdown(
  filePath: string
): Promise<Partial<SkillInfo> | null> {
  try {
    const content = await fs.readFile(filePath, 'utf-8');

    // Extract YAML frontmatter
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
    if (!frontmatterMatch) {
      return null;
    }

    const frontmatter = frontmatterMatch[1];
    const body = content.slice(frontmatterMatch[0].length);

    // Parse YAML (simple implementation for name and description)
    const nameMatch = frontmatter.match(/^name:\s*(.+)$/m);
    const descriptionMatch = frontmatter.match(/^description:\s*(.+)$/m);
    const toolsMatch = frontmatter.match(/^allowed-tools:\s*(.+)$/m);
    const modelMatch = frontmatter.match(/^model:\s*(.+)$/m);

    const skillInfo: Partial<SkillInfo> = {
      name: nameMatch ? nameMatch[1].trim() : '',
      description: descriptionMatch ? descriptionMatch[1].trim() : '',
      path: path.dirname(filePath),
    };

    if (toolsMatch) {
      skillInfo.allowedTools = toolsMatch[1]
        .split(/[,\n]+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0);
    }

    if (modelMatch) {
      skillInfo.model = modelMatch[1].trim();
    }

    return skillInfo;
  } catch (error: any) {
    console.error(`Failed to parse skill markdown at ${filePath}:`, error.message);
    return null;
  }
}

export async function analyzeSkillDirectory(
  dirPath: string,
  source: 'official' | 'custom' = 'custom'
): Promise<SkillInfo | null> {
  const skillMdPath = path.join(dirPath, 'SKILL.md');

  if (!(await exists(skillMdPath))) {
    return null;
  }

  const parsed = await parseSkillMarkdown(skillMdPath);
  if (!parsed || !parsed.name || !parsed.description) {
    return null;
  }

  // Analyze directory structure
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  const files: string[] = [];
  let hasScripts = false;
  const categories: string[] = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      files.push(entry.name);
      if (entry.name === 'scripts') {
        hasScripts = true;
      }
    } else if (entry.isFile() && entry.name !== 'SKILL.md') {
      files.push(entry.name);
    }
  }

  // Infer category from files
  if (files.some((f) => f.includes('pdf'))) categories.push('document');
  if (files.some((f) => f.includes('docx') || f.includes('doc'))) categories.push('document');
  if (files.some((f) => f.includes('pptx') || f.includes('ppt'))) categories.push('presentation');
  if (files.some((f) => f.includes('xlsx') || f.includes('xls'))) categories.push('spreadsheet');
  if (files.some((f) => f.includes('test'))) categories.push('testing');
  if (files.some((f) => f.includes('api'))) categories.push('api');
  if (files.some((f) => f.includes('git'))) categories.push('git');

  return {
    ...parsed,
    source,
    files,
    hasScripts,
    category: categories[0] || 'general',
  } as SkillInfo;
}

export async function scanSkillsDirectory(
  skillsDir: string,
  source: 'official' | 'custom'
): Promise<SkillInfo[]> {
  if (!(await exists(skillsDir))) {
    return [];
  }

  const skills: SkillInfo[] = [];
  const entries = await fs.readdir(skillsDir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isDirectory()) {
      const skillPath = path.join(skillsDir, entry.name);
      const skillInfo = await analyzeSkillDirectory(skillPath, source);
      if (skillInfo) {
        skills.push(skillInfo);
      }
    }
  }

  return skills;
}

export async function searchSkillsByKeyword(
  skills: SkillInfo[],
  keyword: string
): Promise<SkillInfo[]> {
  const lowerKeyword = keyword.toLowerCase();
  return skills.filter(
    (skill) =>
      skill.name.toLowerCase().includes(lowerKeyword) ||
      skill.description.toLowerCase().includes(lowerKeyword) ||
      (skill.category && skill.category.toLowerCase().includes(lowerKeyword))
  );
}

export async function filterSkillsByCategory(
  skills: SkillInfo[],
  category: string
): Promise<SkillInfo[]> {
  return skills.filter(
    (skill) => skill.category?.toLowerCase() === category.toLowerCase()
  );
}
