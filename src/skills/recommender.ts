import * as fs from 'fs/promises';
import * as path from 'path';
import { exists, readFileSafe, readDirSafe } from '../utils/file.js';
import { SkillInfo, ProjectContext, Recommendation } from '../types/skill.js';

export class Recommender {
  async analyzeProject(rootPath: string): Promise<ProjectContext> {
    const context: ProjectContext = {
      languages: [],
      frameworks: [],
      dependencies: [],
      patterns: [],
      structure: {},
    };

    // Analyze package.json if exists
    const packageJsonPath = path.join(rootPath, 'package.json');
    if (await exists(packageJsonPath)) {
      const packageJson = JSON.parse(await readFileSafe(packageJsonPath) || '{}');

      // Extract dependencies
      const allDeps = {
        ...packageJson.dependencies,
        ...packageJson.devDependencies,
      };

      for (const dep of Object.keys(allDeps)) {
        context.dependencies.push(dep);

        // Detect frameworks
        if (dep === 'react' || dep === 'react-dom') {
          context.frameworks.push('React');
        } else if (dep === 'vue') {
          context.frameworks.push('Vue');
        } else if (dep === 'next') {
          context.frameworks.push('Next.js');
        } else if (dep === 'express') {
          context.frameworks.push('Express');
        } else if (dep === '@nestjs/core') {
          context.frameworks.push('NestJS');
        } else if (dep === 'fastify') {
          context.frameworks.push('Fastify');
        } else if (dep === 'prisma') {
          context.frameworks.push('Prisma');
        } else if (dep === 'sequelize' || dep === 'typeorm') {
          context.frameworks.push('ORM');
        } else if (dep === 'mocha' || dep === 'jest' || dep === 'vitest') {
          context.frameworks.push('Testing');
        } else if (dep === '@playwright/test' || dep === '@cypress/browserify-preprocessor') {
          context.frameworks.push('E2E Testing');
        } else if (dep === 'puppeteer' || dep === 'playwright') {
          context.frameworks.push('Browser Automation');
        }
      }
    }

    // Analyze file extensions for languages
    const files = await this.getAllFiles(rootPath);
    const extensionCounts = new Map<string, number>();

    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      extensionCounts.set(ext, (extensionCounts.get(ext) || 0) + 1);
    }

    for (const [ext, count] of extensionCounts) {
      if (ext === '.ts' || ext === '.tsx') {
        context.languages.push('TypeScript');
      } else if (ext === '.js' || ext === '.jsx') {
        context.languages.push('JavaScript');
      } else if (ext === '.py') {
        context.languages.push('Python');
      } else if (ext === '.go') {
        context.languages.push('Go');
      } else if (ext === '.rs') {
        context.languages.push('Rust');
      } else if (ext === '.java') {
        context.languages.push('Java');
      }
    }

    // Analyze directory structure
    const dirs = await this.getAllDirectories(rootPath);
    for (const dir of dirs) {
      const dirName = path.basename(dir).toLowerCase();
      context.structure[dirName] = (context.structure[dirName] || 0) + 1;
    }

    // Detect patterns in files
    for (const file of files) {
      if (file.endsWith('.ts') || file.endsWith('.js') || file.endsWith('.py')) {
        const content = await readFileSafe(file);
        if (content) {
          this.detectPatterns(content, context.patterns);
        }
      }
    }

    // Deduplicate arrays
    context.languages = [...new Set(context.languages)];
    context.frameworks = [...new Set(context.frameworks)];
    context.dependencies = [...new Set(context.dependencies)];
    context.patterns = [...new Set(context.patterns)];

    return context;
  }

  private async getAllFiles(dirPath: string, depth: number = 0): Promise<string[]> {
    if (depth > 10) return []; // Limit recursion depth
    if (dirPath.includes('node_modules') || dirPath.includes('.git')) return [];

    const files: string[] = [];
    const entries = await readDirSafe(dirPath);

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry);
      try {
        const stat = await fs.stat(fullPath);
        if (stat.isFile()) {
          files.push(fullPath);
        } else if (stat.isDirectory()) {
          files.push(...(await this.getAllFiles(fullPath, depth + 1)));
        }
      } catch {
        // Skip files we can't read
      }
    }

    return files;
  }

  private async getAllDirectories(dirPath: string, depth: number = 0): Promise<string[]> {
    if (depth > 10) return [];
    if (dirPath.includes('node_modules') || dirPath.includes('.git')) return [];

    const dirs: string[] = [];
    const entries = await readDirSafe(dirPath);

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry);
      try {
        const stat = await fs.stat(fullPath);
        if (stat.isDirectory()) {
          dirs.push(fullPath);
          dirs.push(...(await this.getAllDirectories(fullPath, depth + 1)));
        }
      } catch {
        // Skip directories we can't read
      }
    }

    return dirs;
  }

  private detectPatterns(content: string, patterns: string[]): void {
    // API patterns
    if (/router\.(get|post|put|delete|patch)/.test(content)) {
      patterns.push('api-endpoints');
    }
    if (/@Get|@Post|@Put|@Delete|@Patch/.test(content)) {
      patterns.push('api-endpoints-decorator');
    }

    // Database patterns
    if (/SELECT.*FROM|UPDATE.*SET|INSERT INTO|DELETE FROM/i.test(content)) {
      patterns.push('database-queries');
    }
    if (/prisma\.(find|create|update|delete)/.test(content)) {
      patterns.push('prisma-orm');
    }

    // Testing patterns
    if (/\b(describe|it|test|spec)\(/.test(content)) {
      patterns.push('testing');
    }
    if (/\b(expect|assert|should)\./.test(content)) {
      patterns.push('testing-assertions');
    }

    // File operations
    if (/fs\.(read|write|exists)/.test(content) || /readFile|writeFile/.test(content)) {
      patterns.push('file-operations');
    }

    // Docker
    if (/FROM |RUN |CMD |EXPOSE /.test(content)) {
      patterns.push('docker');
    }

    // Git operations
    if (/execSync\(`git/.test(content) || /spawn\(`git/.test(content)) {
      patterns.push('git-operations');
    }

    // PDF processing
    if (/pdf|PDF/.test(content)) {
      patterns.push('pdf-processing');
    }
  }

  async recommendSkills(
    projectContext: ProjectContext,
    localSkills: SkillInfo[]
  ): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = [];

    for (const skill of localSkills) {
      const score = this.calculateMatchScore(projectContext, skill);
      if (score >= 30) {
        // Only include skills with decent match score
        const reason = this.generateRecommendationReason(projectContext, skill, score);
        recommendations.push({
          skill,
          score,
          reason,
          matchDetails: {
            languages: projectContext.languages,
            frameworks: projectContext.frameworks,
          },
        });
      }
    }

    // Sort by score descending
    recommendations.sort((a, b) => b.score - a.score);

    // Return top 10
    return recommendations.slice(0, 10);
  }

  private calculateMatchScore(projectContext: ProjectContext, skill: SkillInfo): number {
    let score = 0;
    const skillLower = skill.description.toLowerCase();

    // Language matching (30%)
    for (const lang of projectContext.languages) {
      if (skillLower.includes(lang.toLowerCase())) {
        score += 30;
      }
    }

    // Framework matching (25%)
    for (const fw of projectContext.frameworks) {
      if (skillLower.includes(fw.toLowerCase())) {
        score += 25;
      }
    }

    // Pattern matching (20%)
    for (const pattern of projectContext.patterns) {
      if (skillLower.includes(pattern.toLowerCase())) {
        score += 20;
      }
    }

    // Dependency matching (15%)
    for (const dep of projectContext.dependencies) {
      if (skillLower.includes(dep.toLowerCase())) {
        score += 15;
      }
    }

    // Structure matching (10%)
    if (projectContext.structure.tests && skillLower.includes('test')) {
      score += 10;
    }
    if (projectContext.structure.docs && skillLower.includes('doc')) {
      score += 10;
    }
    if (projectContext.structure.api && skillLower.includes('api')) {
      score += 10;
    }

    // Cap at 100
    return Math.min(score, 100);
  }

  private generateRecommendationReason(
    projectContext: ProjectContext,
    skill: SkillInfo,
    score: number
  ): string {
    const reasons: string[] = [];

    if (projectContext.languages.some((l) => skill.description.toLowerCase().includes(l.toLowerCase()))) {
      reasons.push('matches your project language');
    }

    if (projectContext.frameworks.some((f) => skill.description.toLowerCase().includes(f.toLowerCase()))) {
      reasons.push('matches your framework');
    }

    if (projectContext.patterns.some((p) => skill.description.toLowerCase().includes(p.toLowerCase()))) {
      reasons.push('fits your code patterns');
    }

    if (reasons.length === 0) {
      return 'Based on your project structure';
    }

    return reasons.join(', ');
  }

  async searchGitHubSkills(query: string): Promise<SkillInfo[]> {
    // This would normally call GitHub API or search the official skills
    // For now, return empty array - this can be extended later
    return [];
  }
}
