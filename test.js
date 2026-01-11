import { loadConfig } from './dist/config.js';
import { SyncManager } from './dist/skills/sync-manager.js';
import { OFFICIAL_SKILLS_REPO_URL } from './dist/constants/urls.js';

async function test() {
  console.log('Starting Skill Manager Test...\n');

  const config = loadConfig();
  console.log('Configuration:', {
    officialSkillsRepo: config.officialSkillsRepo,
    officialSkillsDir: config.officialSkillsDir,
    customSkillsDir: config.customSkillsDir,
    cacheDir: config.cacheDir,
    autoUpdateInterval: config.autoUpdateInterval,
  });

  console.log('\nInitializing sync manager...');
  const syncManager = new SyncManager(
    config.officialSkillsDir,
    config.cacheDir,
    config.autoUpdateInterval,
    OFFICIAL_SKILLS_REPO_URL
  );

  console.log('\nStarting initialization (this may take a few minutes on first run)...');
  const initResult = await syncManager.initialize((message) => {
    console.log(`[Sync] ${message}`);
  });

  console.log('\nInitialization result:', initResult);

  if (initResult.success) {
    console.log(`\n✓ Successfully initialized ${initResult.skillsCount} official skills`);
    console.log(`✓ Duration: ${(initResult.duration / 1000).toFixed(2)}s`);

    const skills = await syncManager.getOfficialSkills();
    console.log(`✓ Found ${skills.size} skills in index`);

    console.log('\nSample skills (first 5):');
    let count = 0;
    for (const [name, skill] of skills) {
      if (count >= 5) break;
      console.log(`  - ${name}: ${skill.description.substring(0, 60)}...`);
      count++;
    }

    console.log('\nCategories:');
    const categories = new Map();
    for (const [, skill] of skills) {
      if (skill.category) {
        categories.set(skill.category, (categories.get(skill.category) || 0) + 1);
      }
    }
    for (const [category, count] of categories) {
      console.log(`  - ${category}: ${count} skills`);
    }
  } else {
    console.error(`\n✗ Initialization failed: ${initResult.error}`);
    process.exit(1);
  }

  console.log('\n✓ Test completed successfully!');
}

test().catch((error) => {
  console.error('\n✗ Test failed:', error);
  process.exit(1);
});
