import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function checkGitInstalled(): Promise<boolean> {
  try {
    await execAsync('git --version', { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

export async function cloneRepo(
  url: string,
  targetDir: string,
  onProgress?: (message: string) => void
): Promise<void> {
  const startTime = Date.now();

  try {
    if (onProgress) {
      onProgress(`Cloning repository from ${url}...`);
    }

    const args = ['clone', '--quiet', url, targetDir];
    await execAsync(`git ${args.join(' ')}`, {
      timeout: 300000, // 5 minutes timeout
    });

    if (onProgress) {
      onProgress(`Clone completed in ${((Date.now() - startTime) / 1000).toFixed(2)}s`);
    }
  } catch (error: any) {
    throw new Error(`Failed to clone repository: ${error.message}`);
  }
}

export async function fetchUpdates(repoDir: string): Promise<boolean> {
  try {
    await execAsync('git fetch --quiet', { cwd: repoDir, timeout: 60000 });
    return true;
  } catch (error: any) {
    console.error('Failed to fetch updates:', error.message);
    return false;
  }
}

export async function hasNewCommits(repoDir: string): Promise<boolean> {
  try {
    const { stdout } = await execAsync('git rev-list HEAD...origin/main --count', {
      cwd: repoDir,
      timeout: 10000,
    });

    const count = parseInt(stdout.trim(), 10);
    return count > 0;
  } catch (error: any) {
    console.error('Failed to check for new commits:', error.message);
    return false;
  }
}

export async function pullLatest(repoDir: string): Promise<void> {
  try {
    await execAsync('git pull --quiet origin main', {
      cwd: repoDir,
      timeout: 120000,
    });
  } catch (error: any) {
    throw new Error(`Failed to pull latest changes: ${error.message}`);
  }
}

export async function getRepoInfo(repoDir: string): Promise<{
  branch: string;
  commit: string;
  message: string;
}> {
  try {
    const [branchResult, commitResult, messageResult] = await Promise.all([
      execAsync('git rev-parse --abbrev-ref HEAD', { cwd: repoDir }),
      execAsync('git rev-parse HEAD', { cwd: repoDir }),
      execAsync('git log -1 --pretty=%B', { cwd: repoDir }),
    ]);

    return {
      branch: branchResult.stdout.trim(),
      commit: commitResult.stdout.trim(),
      message: messageResult.stdout.trim(),
    };
  } catch (error: any) {
    throw new Error(`Failed to get repository info: ${error.message}`);
  }
}

export async function getDiff(repoDir: string): Promise<{
  added: string[];
  modified: string[];
  deleted: string[];
}> {
  try {
    const { stdout } = await execAsync('git diff --name-status HEAD...origin/main', {
      cwd: repoDir,
    });

    const added: string[] = [];
    const modified: string[] = [];
    const deleted: string[] = [];

    for (const line of stdout.trim().split('\n')) {
      if (!line) continue;
      const [status, filePath] = line.split('\t');
      if (status.startsWith('A')) {
        added.push(filePath);
      } else if (status.startsWith('M')) {
        modified.push(filePath);
      } else if (status.startsWith('D')) {
        deleted.push(filePath);
      }
    }

    return { added, modified, deleted };
  } catch (error: any) {
    throw new Error(`Failed to get diff: ${error.message}`);
  }
}
